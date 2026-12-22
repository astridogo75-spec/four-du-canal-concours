// Parcourt l'espace équipe comme un navigateur, avec une vraie base de test (TEST_DB_URL).
import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { preparerBase } from "./preparer-base.mjs";

const url = process.env.TEST_DB_URL;
const options = { skip: url ? false : "TEST_DB_URL n'est pas défini" };
const codes = { organisation: "TEST-ORGA-0001", vasseur: "TEST-VASS-0002", benali: "TEST-BENA-0003", orsini: "TEST-ORSI-0004" };
for (const [role, code] of Object.entries(codes)) process.env[`CODE_${role.toUpperCase()}`] = code;
process.env.SECRET_SESSION = "secret-de-test-secret-de-test-secret-de-test";
if (url) process.env.NETLIFY_DB_URL = url;

const { espaceEquipe, lireNotes } = await import("../src/equipe.mjs");
const { ouvrir, lireRole } = await import("../src/acces.mjs");
const { remettreExemples } = await import("../src/equipe-base.mjs");
const { placesRestantes } = await import("../src/inscriptions.mjs");
const { exemples } = await import("../src/exemples.mjs");

let pool;
if (url) {
  before(async () => { pool = await preparerBase(url); });
  beforeEach(async () => { await pool.query("DELETE FROM essais"); await remettreExemples(pool); });
  after(async () => { await pool.end(); await (await import("../src/base.mjs")).pool().end(); });
}

const cookieDe = (role) => ouvrir(role).split(";")[0];
async function aller(role, chemin, donnees, entetes = {}) {
  const r = await espaceEquipe(new Request(`https://exemple.test/equipe${chemin}`, {
    method: donnees ? "POST" : "GET",
    headers: { ...(role && { cookie: cookieDe(role) }), ...entetes },
    body: donnees && new URLSearchParams(donnees),
  }), { ip: "192.0.2.1" });
  return { status: r.status, vers: r.headers.get("location"), cookie: r.headers.get("set-cookie"), texte: await r.text() };
}
const notes = { gout: "6,5", cuisson: "4", presentation: "3", originalite: "2", avis: "Très bien." };
const id = async (nom) => (await pool.query("SELECT id FROM inscriptions WHERE nom = $1", [nom])).rows[0].id;
const compter = async (table) => (await pool.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;
const finir = async () => {
  for (const jure of ["vasseur", "benali", "orsini"]) for (const n of [13, 19]) assert.equal((await aller(jure, `/tartes/${n}`, notes)).status, 303);
};

test("les notes : virgule ou point, demi-point, entre 0 et le barème", () => {
  const essai = (gout) => lireNotes(new Map(Object.entries({ ...notes, gout }))).erreurs.gout;
  for (const ok of ["0", "8", "6,5", "6.5", "7,0"]) assert.equal(essai(ok), undefined, ok);
  for (const non of ["", "8,5", "9", "-1", "6,25", "abc", "1e1", "6,5 5"]) assert.ok(essai(non), non);
});

test("un accès falsifié, expiré ou d'un ancien code est refusé", () => {
  const cookie = cookieDe("vasseur");
  assert.equal(lireRole(cookie), "vasseur");
  assert.equal(lireRole(cookie.replace("vasseur", "organisation")), undefined);
  assert.equal(lireRole(cookie, Date.now() + 13 * 3600_000), undefined);
  process.env.CODE_VASSEUR = "AUTRE-CODE-9999";
  assert.equal(lireRole(cookie), undefined);
  process.env.CODE_VASSEUR = codes.vasseur;
});

test("chaque code ouvre son espace, avec ou sans tirets", options, async () => {
  assert.equal((await aller(null, "/entrer", { code: codes.organisation })).vers, "/equipe/participants");
  const r = await aller(null, "/entrer", { code: "testvass0002" });
  assert.equal(r.vers, "/equipe/tartes");
  assert.match(r.cookie, /HttpOnly; Secure; SameSite=Strict/);
});

test("cinq codes faux bloquent aussi le bon code", options, async () => {
  for (let i = 0; i < 5; i++) assert.equal((await aller(null, "/entrer", { code: "faux" })).status, 422);
  assert.equal((await aller(null, "/entrer", { code: codes.organisation })).status, 429);
  await pool.query("UPDATE essais SET le = now() - interval '16 minutes'");
  assert.equal((await aller(null, "/entrer", { code: codes.organisation })).status, 303);
});

test("sans code, un juré ou un autre site ne peut rien faire côté organisation", options, async () => {
  const p = await id("Girard");
  const actions = ["/exemples", "/cloture", "/reouverture", "/absence", `/participants/${p}/annuler`, `/participants/${p}/tarte`, `/participants/${p}/coordonnees`];
  for (const a of actions) {
    assert.equal((await aller(null, a, { x: "1" })).status, 401, a);
    assert.equal((await aller("vasseur", a, { x: "1" })).status, 404, a);
    assert.equal((await aller("organisation", a, { x: "1" }, { origin: "https://autre.test" })).status, 403, a);
  }
  for (const page of ["/participants", `/participants/${p}`, "/classement", "/fiches", "/exemples"]) {
    assert.equal((await aller(null, page)).vers, "/equipe", page);
    assert.equal((await aller("vasseur", page)).status, 404, page);
  }
  assert.equal((await aller("organisation", "/tartes/4")).status, 404);
  assert.equal(await compter("inscriptions"), 8);
});

test("le jury ne reçoit ni nom de participant, ni note d'un autre juré", options, async () => {
  for (const page of ["/tartes", "/tartes/4", "/tartes/13"]) {
    const { status, texte } = await aller("benali", page);
    assert.equal(status, 200);
    for (const p of exemples) {
      assert.ok(!texte.includes(p.nom) && !texte.includes(p.courriel), `${page} montre ${p.nom}`);
      for (const autre of ["vasseur", "orsini"]) if (p.notes) assert.ok(!texte.includes(p.notes[autre][4]));
    }
  }
});

test("classement des exemples : Lina devance Hugo grâce au goût", options, async () => {
  const { texte } = await aller("organisation", "/classement");
  const ordre = [...texte.matchAll(/<strong>(\p{L}+) (?:Morel|Petit|Caron|Lefort)<\/strong>/gu)].map((m) => m[1]);
  assert.deepEqual(ordre, ["Lina", "Hugo", "Inès", "Marc"]);
  assert.match(texte, /Provisoire/);
  assert.match(texte, /16,83/);
  assert.match(texte, /Départagé au goût/);
});

test("clôture refusée s'il manque des notes, puis tout est verrouillé jusqu'à la réouverture", options, async () => {
  assert.equal((await aller("organisation", "/cloture", {})).vers, "/equipe/classement?ok=erreur-incomplet");
  await finir();
  assert.equal((await aller("organisation", "/cloture", {})).vers, "/equipe/classement?ok=close");
  assert.equal((await aller("vasseur", "/tartes/4", { ...notes, gout: "0" })).vers, "/equipe/tartes?ok=erreur-close");
  const p = await id("Girard");
  assert.match((await aller("organisation", `/participants/${p}/tarte`, { tarte_nom: "A", tarte_ingredients: "B", tarte_allergenes: "C" })).vers, /erreur-close/);
  const fiches = (await aller("organisation", "/fiches")).texte;
  assert.equal(fiches.match(/class="fiche /g).length, 6);
  for (const nom of ["Vasseur", "Benali", "Orsini"]) assert.ok(!fiches.includes(nom), nom);
  await aller("organisation", "/reouverture", {});
  assert.equal((await aller("vasseur", "/tartes/4", notes)).vers, "/equipe/tartes?ok=note");
});

test("un juré absent ne bloque plus la clôture, le dernier présent est gardé", options, async () => {
  for (const jure of ["vasseur", "benali"]) for (const n of [13, 19]) await aller(jure, `/tartes/${n}`, notes);
  assert.equal((await aller("organisation", "/absence", { jure: "orsini", absent: "oui" })).vers, "/equipe/absence?jure=orsini");
  assert.match((await aller("organisation", "/absence?jure=orsini")).texte, /a noté 4 tartes sur 6/);
  assert.match((await aller("organisation", "/absence", { jure: "orsini", absent: "oui", confirme: "oui" })).vers, /ok=absent/);
  assert.match((await aller("organisation", "/absence", { jure: "vasseur", absent: "oui", confirme: "oui" })).vers, /erreur-fini/);
  assert.equal((await aller("orsini", "/tartes/13", notes)).vers, "/equipe/tartes");
  assert.equal(await compter("notes"), 16);
  assert.match((await aller("organisation", "/cloture", {})).vers, /ok=close/);
});

test("le dernier juré présent ne peut pas être déclaré absent", options, async () => {
  await pool.query("DELETE FROM notes");
  for (const jure of ["vasseur", "benali"]) assert.match((await aller("organisation", "/absence", { jure, absent: "oui" })).vers, /ok=absent/);
  assert.match((await aller("organisation", "/absence", { jure: "orsini", absent: "oui" })).vers, /erreur-dernier/);
});

test("le classement montre à l'organisation les notes de chaque juré", options, async () => {
  const { texte } = await aller("organisation", "/classement");
  assert.match(texte, /Malik Benali.{1,3}: 16,5.sur.20/);
  assert.match(texte, /Le bord pourrait être plus régulier/);
});

test("clôture et note envoyées ensemble : jamais de note après la clôture", options, async () => {
  await finir();
  for (let i = 0; i < 10; i++) {
    await aller("organisation", "/reouverture", {});
    await Promise.all([aller("organisation", "/cloture", {}), ...["vasseur", "benali", "orsini"].map((j) => aller(j, "/tartes/13", { ...notes, gout: String(i % 8) }))]);
    const avant = (await pool.query("SELECT * FROM notes ORDER BY 1, 2")).rows;
    await aller("vasseur", "/tartes/13", { ...notes, gout: "8" });
    assert.deepEqual((await pool.query("SELECT * FROM notes ORDER BY 1, 2")).rows, avant);
  }
});

test("annuler libère la place, sauf si la tarte est reçue", options, async () => {
  assert.equal(await placesRestantes(pool, 20), 12);
  assert.match((await aller("organisation", `/participants/${await id("Girard")}/annuler`, {})).vers, /ok=annule/);
  assert.equal(await placesRestantes(pool, 20), 13);
  assert.match((await aller("organisation", `/participants/${await id("Morel")}/annuler`, {})).vers, /erreur-tarte/);
  assert.equal(await placesRestantes(pool, 20), 13);
});

test("recevoir une tarte donne un numéro libre, gardé après une correction", options, async () => {
  const p = await id("Girard");
  const tarte = { tarte_nom: "<b>Fraises</b>", tarte_ingredients: "Fraises", tarte_allergenes: "Aucun" };
  assert.equal((await aller("organisation", `/participants/${p}/tarte`, { ...tarte, tarte_allergenes: "" })).status, 422);
  await aller("organisation", `/participants/${p}/tarte`, tarte);
  const lire = async () => (await pool.query("SELECT tarte_numero AS n FROM inscriptions WHERE id = $1", [p])).rows[0].n;
  const numero = await lire();
  assert.ok(numero >= 1 && numero <= 20 && ![4, 7, 11, 13, 16, 19].includes(numero));
  await aller("organisation", `/participants/${p}/tarte`, { ...tarte, tarte_nom: "Fraises & <i>menthe</i>" });
  assert.equal(await lire(), numero);
  assert.ok(!(await aller("vasseur", `/tartes/${numero}`)).texte.includes("<i>menthe"));
  await aller("vasseur", `/tartes/${numero}`, notes);
  assert.match((await aller("organisation", `/participants/${p}/reception-annulee`, {})).vers, /erreur-notee/);
});

test("corriger une adresse déjà prise est refusé", options, async () => {
  const r = await aller("organisation", `/participants/${await id("Girard")}/coordonnees`, { prenom: "Théo", nom: "Girard", courriel: "lina.morel@exemple.fr", telephone: "" });
  assert.equal(r.status, 422);
  assert.match(r.texte, /déjà utilisée/);
});

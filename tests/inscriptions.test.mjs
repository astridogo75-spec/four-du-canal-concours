// Ces tests vident la table : ils demandent une base de test dédiée, dans TEST_DB_URL.
import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getDatabase } from "@netlify/database";
import { FORMAT_NUMERO, inscrire, numeroExiste, placesRestantes } from "../src/inscriptions.mjs";

const url = process.env.TEST_DB_URL;
const options = { skip: url ? false : "TEST_DB_URL n'est pas défini" };
const personne = (n) => ({ prenom: "Test", nom: `N${n}`, courriel: `p${n}@exemple.fr`, telephone: "" });
let pool;

if (url) {
  before(async () => {
    pool = getDatabase({ connectionString: url }).pool;
    await pool.query("DROP TABLE IF EXISTS inscriptions");
    await pool.query(await readFile("netlify/database/migrations/20261222160000_creer_inscriptions.sql", "utf8"));
  });
  beforeEach(() => pool.query("DELETE FROM inscriptions"));
  after(() => pool.end());
}

test("une inscription est enregistrée avec un numéro", options, async () => {
  const { etat, numero } = await inscrire(pool, personne(1), 20);
  assert.equal(etat, "inscrit");
  assert.match(numero, FORMAT_NUMERO);
  assert.equal(await numeroExiste(pool, numero), true);
  assert.equal(await placesRestantes(pool, 20), 19);
});

test("40 envois simultanés remplissent exactement 20 places", options, async () => {
  const r = await Promise.all(Array.from({ length: 40 }, (_, n) => inscrire(pool, personne(n), 20)));
  assert.equal(r.filter((x) => x.etat === "inscrit").length, 20);
  assert.equal(r.filter((x) => x.etat === "complet").length, 20);
  assert.equal(await placesRestantes(pool, 20), 0);
});

test("la même adresse envoyée 5 fois en même temps n'est inscrite qu'une fois", options, async () => {
  const r = await Promise.all(Array.from({ length: 5 }, () => inscrire(pool, personne(1), 20)));
  assert.equal(r.filter((x) => x.etat === "inscrit").length, 1);
  assert.equal(r.filter((x) => x.etat === "doublon").length, 4);
});

import { concours, criteres, jures } from "./concours.mjs";
import { pool } from "./base.mjs";
import { html } from "./reponse-html.mjs";
import { lireReponses, verifier } from "./validation.mjs";
import { classer } from "./classement.mjs";
import * as acces from "./acces.mjs";
import * as base from "./equipe-base.mjs";
import * as pages from "./equipe-pages.mjs";

const aller = (url, entetes = {}) => new Response(null, { status: 303, headers: { Location: url, "Cache-Control": "no-store", ...entetes } });
const accueilDe = (role) => (role === "organisation" ? "/equipe/participants" : "/equipe/tartes");
const introuvable = (role) => html(pages.pageSimple(role, "Page introuvable", "Cette page n'existe pas, ou l'élément a été supprimé."), 404);
const texte = (formulaire, nom, max) => {
  const valeur = formulaire.get(nom);
  return typeof valeur === "string" ? valeur.normalize("NFC").replace(/\r\n/g, "\n").trim().slice(0, max + 1) : "";
};

function verifierTextes(champs) {
  const erreurs = {};
  for (const [id, valeur, max, manque] of champs) {
    if (!valeur) erreurs[id] = manque;
    else if (valeur.length > max) erreurs[id] = `Raccourcissez ce texte à ${max} caractères au plus.`;
  }
  return erreurs;
}

export function lireNotes(formulaire) {
  const saisie = {}, notes = {}, erreurs = {};
  for (const c of criteres) {
    saisie[c.id] = texte(formulaire, c.id, 20);
    const n = /^\d{1,2}([.,]\d+)?$/.test(saisie[c.id]) ? Number(saisie[c.id].replace(",", ".")) : NaN;
    if (!saisie[c.id]) erreurs[c.id] = `Donnez une note entre 0 et ${c.bareme}.`;
    else if (!(n <= c.bareme)) erreurs[c.id] = `« ${saisie[c.id]} » ne convient pas. Donnez une note entre 0 et ${c.bareme}.`;
    else if (!Number.isInteger(n * 2)) erreurs[c.id] = "Notez par demi-point, par exemple 2 ou 2,5.";
    else notes[c.id] = n;
  }
  saisie.avis = texte(formulaire, "avis", 1000);
  Object.assign(erreurs, verifierTextes([["avis", saisie.avis, 1000, "Écrivez au moins une phrase pour le participant."]]));
  return { saisie, notes, erreurs };
}

async function donneesClassement() {
  const [tartes, etat] = await Promise.all([base.lireTartesNotees(pool()), base.etatNotation(pool())]);
  const presents = base.presents(etat);
  return { tartes, etat, presents, resultat: classer(tartes, presents) };
}

async function entrer(formulaire, ip) {
  if (await acces.estBloque(pool(), ip)) return html(pages.pageEntree("trop d'essais. Attendez 15 minutes, puis recommencez."), 429);
  const role = acces.roleDuCode(texte(formulaire, "code", 60));
  if (!role) {
    await acces.noterEchec(pool(), ip);
    return html(pages.pageEntree("ce code n'existe pas. Vérifiez-le, puis recommencez."), 422);
  }
  await acces.oublierEchecs(pool(), ip);
  return aller(accueilDe(role), { "Set-Cookie": acces.ouvrir(role) });
}

async function organisation(methode, chemin, url, formulaire) {
  const role = "organisation";
  const ok = url.searchParams.get("ok");
  const post = methode === "POST";
  const fiche = chemin.match(/^\/participants\/(\d{1,9})(?:\/([a-z-]+))?$/);

  if (chemin === "/participants" && !post)
    return html(pages.pageParticipants(await base.listerParticipants(pool()), (url.searchParams.get("q") ?? "").trim().slice(0, 80), ok, concours.places));

  if (fiche) {
    const id = Number(fiche[1]);
    const action = fiche[2];
    const p = await base.lireParticipant(pool(), id);
    if (!p) return introuvable(role);
    const ici = `/equipe/participants/${id}`;
    const { close } = await base.etatNotation(pool());
    if (!post && !action) return html(pages.pageParticipant(p, { ok, close }));
    if (!post && action === "annuler") return p.tarte_numero ? aller(`${ici}?ok=erreur-tarte`) : html(pages.pageAnnuler(p));
    if (post && action === "annuler")
      return aller((await base.annulerInscription(pool(), id)) ? "/equipe/participants?ok=annule" : `${ici}?ok=erreur-tarte`);
    if (post && action === "coordonnees") {
      const saisie = lireReponses(formulaire);
      const { conditions, reglement, ...erreurs } = verifier(saisie);
      if (!Object.keys(erreurs).length) {
        if ((await base.corrigerCoordonnees(pool(), id, saisie)) === "corrige") return aller(`${ici}?ok=corrige`);
        erreurs.courriel = "Cette adresse est déjà utilisée par une autre inscription.";
      }
      return html(pages.pageParticipant(p, { erreurs, saisie, close }), 422);
    }
    if (post && action === "tarte") {
      const saisie = { tarte_nom: texte(formulaire, "tarte_nom", 100), tarte_ingredients: texte(formulaire, "tarte_ingredients", 500), tarte_allergenes: texte(formulaire, "tarte_allergenes", 300) };
      const erreurs = verifierTextes([
        ["tarte_nom", saisie.tarte_nom, 100, "Écrivez le nom de la tarte."],
        ["tarte_ingredients", saisie.tarte_ingredients, 500, "Écrivez les ingrédients."],
        ["tarte_allergenes", saisie.tarte_allergenes, 300, "Écrivez les allergènes, ou « Aucun »."],
      ]);
      if (Object.keys(erreurs).length) return html(pages.pageParticipant(p, { erreurs, saisie, close }), 422);
      const r = await base.enregistrerTarte(pool(), id, { nom: saisie.tarte_nom, ingredients: saisie.tarte_ingredients, allergenes: saisie.tarte_allergenes });
      return r === "absent" ? introuvable(role) : aller(`${ici}?ok=${r === "close" ? "erreur-close" : r}`);
    }
    if (post && action === "reception-annulee") {
      const r = await base.annulerReception(pool(), id);
      return aller(`${ici}?ok=${r === "retiree" ? r : `erreur-${r}`}`);
    }
    return post ? introuvable(role) : aller(ici);
  }

  if (chemin === "/classement" && !post) return html(pages.pageClassement({ ...(await donneesClassement()), ok }));
  if (chemin === "/fiches" && !post) return html(pages.pageFiches(await donneesClassement()));
  if (chemin === "/cloture" && post) return aller(`/equipe/classement?ok=${(await base.clore(pool())) === "close" ? "close" : "erreur-incomplet"}`);
  if (chemin === "/reouverture" && post) {
    await base.rouvrir(pool());
    return aller("/equipe/classement?ok=rouverte");
  }
  if (chemin === "/absence") {
    const jure = jures.find((j) => j.id === (post ? formulaire : url.searchParams).get("jure"));
    if (!jure) return introuvable(role);
    if (!post) {
      const tartes = await base.lireTartesNotees(pool());
      return html(pages.pageDepart(jure, tartes.filter((t) => t.notes[jure.id]).length, tartes.length));
    }
    const r = await base.changerAbsence(pool(), jure.id, formulaire.get("absent") === "oui", formulaire.get("confirme") === "oui");
    if (r === "confirmer") return aller(`/equipe/absence?jure=${jure.id}`);
    return aller(`/equipe/classement?ok=${["close", "dernier", "fini"].includes(r) ? `erreur-${r}` : r}`);
  }
  if (chemin === "/exemples") {
    if (!post) return html(pages.pageExemples((await base.listerParticipants(pool())).length));
    await base.remettreExemples(pool());
    return aller("/equipe/participants?ok=exemples");
  }
  return introuvable(role);
}

async function jury(role, methode, chemin, url, formulaire) {
  if (chemin === "/tartes" && methode === "GET") {
    const [tartes, etat] = await Promise.all([base.listerTartes(pool(), role), base.etatNotation(pool())]);
    return html(pages.pageTartes({ role, tartes, etat, ok: url.searchParams.get("ok") }));
  }
  const numero = Number(chemin.match(/^\/tartes\/(\d{1,3})$/)?.[1]);
  if (!numero) return introuvable(role);
  const [tarte, etat] = await Promise.all([base.lireTarte(pool(), numero, role), base.etatNotation(pool())]);
  if (!tarte) return introuvable(role);
  if (methode === "GET") return html(pages.pageNoter({ role, tarte, etat }));
  const { saisie, notes, erreurs } = lireNotes(formulaire);
  if (Object.keys(erreurs).length) return html(pages.pageNoter({ role, tarte, etat, saisie, erreurs }), 422);
  const r = await base.enregistrerNotes(pool(), numero, role, notes, saisie.avis);
  return aller(`/equipe/tartes${r === "note" ? "?ok=note" : r === "close" ? "?ok=erreur-close" : ""}`);
}

export async function espaceEquipe(requete, contexte) {
  const url = new URL(requete.url);
  const chemin = url.pathname.replace(/^\/equipe/, "").replace(/\/$/, "");
  const methode = requete.method === "HEAD" ? "GET" : requete.method;
  if (!["GET", "POST"].includes(methode)) return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
  if (!acces.estConfigure()) return html(pages.pageSimple(undefined, "Espace non configuré", "Les codes d'accès ne sont pas encore enregistrés dans les réglages de l'hébergeur.", "/"), 503);
  // Un autre site ne peut pas envoyer de formulaire à la place de l'équipe.
  if (methode === "POST" && requete.headers.get("origin") && new URL(requete.headers.get("origin")).host !== url.host)
    return html(pages.pageSimple(undefined, "Demande refusée", "Cette demande vient d'un autre site."), 403);
  try {
    let formulaire;
    if (methode === "POST") {
      const type = requete.headers.get("content-type") ?? "";
      formulaire = /form/.test(type) ? await requete.formData() : new FormData();
    }
    const role = acces.lireRole(requete.headers.get("cookie"));
    if (chemin === "/entrer" && methode === "POST") return await entrer(formulaire, contexte?.ip ?? "inconnue");
    if (chemin === "/sortir" && methode === "POST") return aller("/equipe", { "Set-Cookie": acces.fermer() });
    if (!role) {
      if (methode === "POST") return html(pages.pageEntree("votre accès est terminé. Entrez de nouveau votre code."), 401);
      return chemin === "" ? html(pages.pageEntree()) : aller("/equipe");
    }
    if (chemin === "" || chemin === "/entrer") return aller(accueilDe(role));
    return role === "organisation"
      ? await organisation(methode, chemin, url, formulaire)
      : await jury(role, methode, chemin, url, formulaire);
  } catch (erreur) {
    console.error("Espace équipe :", erreur.code ?? erreur.name);
    return html(pages.pageSimple(undefined, "Le service ne répond pas", "Rien n'a été enregistré. Revenez en arrière et recommencez dans quelques minutes."), 503);
  }
}

import { createHmac } from "node:crypto";
import { criteres, jures } from "./concours.mjs";
import { document, echapper as e } from "./gabarit.mjs";
import { champ, resumeErreurs } from "./formulaire.mjs";
import { totalJure } from "./classement.mjs";

const nombre = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
const nomJure = (id) => jures.find((j) => j.id === id)?.nom;
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

const MENUS = {
  organisation: [["/equipe/participants", "Participants"], ["/equipe/classement", "Classement"], ["/equipe/fiches", "Fiches"]],
  jury: [["/equipe/tartes", "Mes tartes"]],
};

function pageEquipe({ titre, role, contenu, chemin = "", prefixe = "", scripts = [] }) {
  const menu = role ? MENUS[role === "organisation" ? role : "jury"] : [];
  const quitter = role
    ? `<li><form method="post" action="/equipe/sortir"><button class="bouton-lien fdc-lien fdc-lien--seul">Quitter</button></form></li>`
    : "";
  return document({
    titre: `${prefixe}${titre} | Espace équipe`,
    scripts,
    corps: `<a class="fdc-bouton fdc-evitement" href="#contenu">Aller au contenu</a>
<aside class="bandeau" aria-label="Avertissement"><p class="fdc-page"><strong>Projet d'étude : concours et participants fictifs.</strong></p></aside>
<header class="fdc-entete">
  <div class="fdc-page">
    <a class="fdc-logo fdc-logo--horizontal" href="/equipe" aria-label="Espace équipe du Four du Canal"></a>
    ${role ? `<nav class="fdc-nav nav-equipe" aria-label="Principale"><ul>
${menu.map(([url, nom]) => `      <li><a class="fdc-lien fdc-lien--seul" href="${url}"${chemin === url ? ' aria-current="page"' : ""}>${nom}</a></li>`).join("\n")}
      ${quitter}
    </ul></nav>` : ""}
  </div>
</header>
<main id="contenu" tabindex="-1"><div class="fdc-page page-simple fdc-pile">
<div>${role ? `<p class="fdc-aide qui">${role === "organisation" ? "Organisation" : `Jury : ${e(nomJure(role))}`}</p>` : ""}
<h1 class="titre-1">${e(titre)}</h1></div>
${contenu}
</div></main>`,
  });
}

const message = (genre, titre, texte = "", alerte = genre === "erreur") =>
  `<div class="fdc-message fdc-message--${genre}" id="resume" role="${alerte ? "alert" : "status"}" tabindex="-1"><h2 class="titre-3">${titre}</h2>${texte ? `<p>${texte}</p>` : ""}</div>`;

// Messages affichés après une action. L'adresse ne contient que la clé.
const MESSAGES = {
  corrige: ["reussite", "Coordonnées enregistrées"],
  recue: ["reussite", "Tarte enregistrée", "Posez son numéro à côté d'elle."],
  retiree: ["reussite", "Réception annulée"],
  annule: ["reussite", "Inscription annulée", "La place est de nouveau disponible sur la page du concours."],
  close: ["reussite", "Notation close", "Le classement est définitif et les fiches sont prêtes."],
  rouverte: ["reussite", "Notation rouverte", "Les jurés peuvent de nouveau modifier leurs notes."],
  absent: ["reussite", "Juré déclaré absent", "Ses notes ne comptent plus."],
  present: ["reussite", "Juré de nouveau présent"],
  exemples: ["reussite", "Exemples remis à zéro"],
  note: ["reussite", "Notes enregistrées", "Vous pouvez les modifier jusqu'à la clôture."],
  "erreur-close": ["erreur", "La notation est close", "Rien n'a été modifié. Il faut d'abord la rouvrir."],
  "erreur-notee": ["erreur", "Réception conservée", "Un juré a déjà noté cette tarte."],
  "erreur-tarte": ["erreur", "Inscription conservée", "La tarte est déjà reçue. Annulez d'abord sa réception."],
  "erreur-incomplet": ["erreur", "Notation non close", "Il manque des notes, ou aucune tarte n'est reçue."],
  "erreur-fini": ["erreur", "Juré conservé", "Il a noté toutes les tartes : ses notes comptent."],
  "erreur-dernier": ["erreur", "Juré conservé", "Il faut au moins un juré présent."],
};
const retour = (cle) => (Object.hasOwn(MESSAGES, cle ?? "") ? message(...MESSAGES[cle]) : "");

const etiquette = (texte, confirme) => `<span class="fdc-etiquette${confirme ? " fdc-etiquette--confirme" : ""}">${texte}</span>`;
const tableau = (id, titre, tetes, lignes) => `<div class="fdc-defile" role="region" aria-labelledby="${id}" tabindex="0">
<table class="fdc-tableau"><caption id="${id}">${titre}</caption>
<thead><tr>${tetes.map((t) => `<th scope="col">${t}</th>`).join("")}</tr></thead>
<tbody>${lignes.join("\n")}</tbody></table></div>`;
const lienRetour = (url, texte) => `<p><a class="fdc-lien fdc-lien--seul" href="${url}">${texte}</a></p>`;
const bouton = (action, texte, genre = "", caches = {}) => `<form method="post" action="${action}">${Object.entries(caches).map(([k, v]) => `<input type="hidden" name="${k}" value="${v}">`).join("")}<button class="fdc-bouton${genre && ` fdc-bouton--${genre}`}">${texte}</button></form>`;

export const pageEntree = (erreur = "") => pageEquipe({
  titre: "Espace équipe",
  prefixe: erreur && "Erreur : ",
  contenu: `<p class="fdc-texte">Cet espace est réservé à la pâtisserie et au jury du concours.</p>
<form method="post" action="/equipe/entrer">
<div class="fdc-champ">
  <label class="fdc-libelle" for="code">Votre code personnel</label>
  ${erreur ? `<span class="fdc-erreur" id="code-erreur" role="alert">Erreur : ${erreur}</span>` : ""}
  <input class="fdc-saisie" id="code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required${erreur ? ' aria-invalid="true" aria-describedby="code-erreur" autofocus' : ""}>
</div>
<button class="fdc-bouton" type="submit">Entrer</button>
</form>
<p class="fdc-aide fdc-texte">L'accès reste ouvert 12 heures sur cet appareil. Un cookie, limité à cet espace, sert uniquement à vous reconnaître.</p>
${lienRetour("/", "Aller à la page du concours")}`,
});

export const pageSimple = (role, titre, texte, url = "/equipe") =>
  pageEquipe({ titre, role, contenu: `<p class="fdc-texte">${texte}</p>${lienRetour(url, url === "/" ? "Aller à la page du concours" : "Revenir à l'espace équipe")}` });

/* Organisation */

const sansAccent = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function pageParticipants(tous, recherche, ok, places) {
  const trouves = tous.filter((p) => sansAccent(`${p.prenom} ${p.nom} ${p.prenom}`).includes(sansAccent(recherche)));
  const recues = tous.filter((p) => p.tarte_numero).length;
  const lignes = trouves.map((p) => `<tr><th scope="row"><a class="fdc-lien fdc-lien--seul" href="/equipe/participants/${p.id}">${e(p.prenom)} ${e(p.nom)}</a></th><td>${p.tarte_numero ? etiquette("Tarte reçue", true) : etiquette("Inscrit")}</td><td>${p.tarte_numero ? `N° ${p.tarte_numero}, ${e(p.tarte_nom)}` : "Pas encore"}</td></tr>`);
  return pageEquipe({
    titre: "Participants", role: "organisation", chemin: "/equipe/participants",
    contenu: `${retour(ok)}
<p>${pluriel(tous.length, "inscription", "inscriptions")} sur ${places} places, ${pluriel(recues, "tarte reçue", "tartes reçues")}.</p>
<form class="recherche" method="get" action="/equipe/participants" role="search">
  <div><label class="fdc-libelle" for="q">Chercher un nom</label><input class="fdc-saisie" id="q" name="q" type="search" value="${e(recherche)}"></div>
  <button class="fdc-bouton fdc-bouton--second">Chercher</button>
</form>
${lignes.length ? tableau("t-participants", recherche ? `Résultats pour « ${e(recherche)} »` : "Tous les participants", ["Nom", "État", "Tarte"], lignes) : `<p>${recherche ? "Aucun participant ne porte ce nom." : "Personne n'est encore inscrit."}</p>`}
${recherche ? lienRetour("/equipe/participants", "Voir tous les participants") : ""}
<section class="fdc-pile fdc-texte zone-exemples"><h2 class="titre-2">Démonstration</h2>
<p>Pour repartir de huit participants inventés.</p>
<p><a class="fdc-bouton fdc-bouton--second" href="/equipe/exemples">Remettre les exemples à zéro</a></p></section>`,
  });
}

const LIBELLES_TARTE = { tarte_nom: "Nom de la tarte", tarte_ingredients: "Ingrédients", tarte_allergenes: "Allergènes" };
const LIBELLES_PERSONNE = { prenom: "Prénom", nom: "Nom", courriel: "Adresse e-mail", telephone: "Téléphone" };

const champTexte = (id, libelle, valeur, erreurs, aide = "") => {
  const decrit = [aide && `${id}-aide`, erreurs[id] && `${id}-erreur`].filter(Boolean).join(" ");
  return `<div class="fdc-champ"><label class="fdc-libelle" for="${id}">${libelle}</label>
${aide ? `<span class="fdc-aide" id="${id}-aide">${aide}</span>` : ""}${erreurs[id] ? `<span class="fdc-erreur" id="${id}-erreur">Erreur : ${e(erreurs[id])}</span>` : ""}
<textarea class="fdc-saisie" id="${id}" name="${id}" rows="3" required${erreurs[id] ? ' aria-invalid="true"' : ""}${decrit ? ` aria-describedby="${decrit}"` : ""}>${e(valeur ?? "")}</textarea></div>`;
};
const champLigne = (id, libelle, valeur, erreurs) => `<div class="fdc-champ"><label class="fdc-libelle" for="${id}">${libelle}</label>
${erreurs[id] ? `<span class="fdc-erreur" id="${id}-erreur">Erreur : ${e(erreurs[id])}</span>` : ""}
<input class="fdc-saisie" id="${id}" name="${id}" autocomplete="off" value="${e(valeur ?? "")}" required${erreurs[id] ? ` aria-invalid="true" aria-describedby="${id}-erreur"` : ""}></div>`;

const ZONE_ENVOI = `<div id="envoi-message" role="alert"></div>`;

export function pageParticipant(p, { ok, erreurs = {}, saisie = {}, close = false } = {}) {
  const v = { ...p, telephone: p.telephone ?? "", ...saisie };
  const recue = Boolean(p.tarte_numero);
  return pageEquipe({
    titre: `${p.prenom} ${p.nom}`, role: "organisation", prefixe: Object.keys(erreurs).length ? "Erreur : " : "", scripts: ["inscription"],
    contenu: `${resumeErreurs(erreurs, { ...LIBELLES_TARTE, ...LIBELLES_PERSONNE })}${retour(ok)}
<p>Inscription ${p.numero}. ${recue ? etiquette("Tarte reçue", true) : etiquette("Inscrit")}</p>
<section class="fdc-pile"><h2 class="titre-2">${recue ? `Tarte n° ${p.tarte_numero}` : "Recevoir la tarte"}</h2>
${close ? `<p>La notation est close : la tarte ne peut plus être modifiée.${recue ? ` ${e(p.tarte_nom)}.` : ""}</p>` : `<form method="post" action="/equipe/participants/${p.id}/tarte" novalidate data-envoi>
${recue ? "" : `<p class="fdc-aide fdc-texte">L'outil tire un numéro au hasard. Le jury lira ces informations, sans le nom du participant.</p>`}
${champLigne("tarte_nom", LIBELLES_TARTE.tarte_nom, v.tarte_nom, erreurs)}
${champTexte("tarte_ingredients", LIBELLES_TARTE.tarte_ingredients, v.tarte_ingredients, erreurs)}
${champTexte("tarte_allergenes", LIBELLES_TARTE.tarte_allergenes, v.tarte_allergenes, erreurs, "Écrivez « Aucun » s'il n'y en a pas.")}
${ZONE_ENVOI}
<button class="fdc-bouton">${recue ? "Enregistrer la tarte" : "Recevoir la tarte"}</button></form>
${recue && !p.nb_notes ? bouton(`/equipe/participants/${p.id}/reception-annulee`, "Annuler la réception", "second") : ""}`}
</section>
<section class="fdc-pile"><h2 class="titre-2">Coordonnées</h2>
<form method="post" action="/equipe/participants/${p.id}/coordonnees" novalidate data-envoi>
${champ("prenom", v, erreurs, { remplissage: "off" })}
${champ("nom", v, erreurs, { remplissage: "off" })}
${champ("courriel", v, erreurs, { type: "email", remplissage: "off" })}
${champ("telephone", v, erreurs, { type: "tel", remplissage: "off", facultatif: true })}
<div class="envoi-message" role="alert"></div>
<button class="fdc-bouton fdc-bouton--second">Enregistrer les coordonnées</button></form></section>
${recue ? "" : `<section class="fdc-pile"><h2 class="titre-2">Annuler l'inscription</h2>
<p><a class="fdc-bouton fdc-bouton--danger" href="/equipe/participants/${p.id}/annuler">Annuler cette inscription</a></p></section>`}
${lienRetour("/equipe/participants", "Revenir aux participants")}`,
  });
}

export const pageAnnuler = (p) => pageEquipe({
  titre: `Annuler l'inscription de ${p.prenom} ${p.nom} ?`, role: "organisation",
  contenu: `<p class="fdc-texte">Ses coordonnées seront effacées et sa place redeviendra disponible. Cette action est définitive.</p>
<div class="fdc-groupe">${bouton(`/equipe/participants/${p.id}/annuler`, "Oui, annuler l'inscription", "danger")}
<a class="fdc-bouton fdc-bouton--second" href="/equipe/participants/${p.id}">Non, la garder</a></div>`,
});

export const pageDepart = (jure, faites, total) => pageEquipe({
  titre: `${jure.nom} ne peut pas finir de noter ?`, role: "organisation",
  contenu: `<p class="fdc-texte">Ce juré a noté ${faites} tartes sur ${total}. S'il part maintenant, aucune de ses notes ne comptera : toutes les tartes doivent être jugées par les mêmes personnes.</p>
<p class="fdc-texte">Ses notes restent enregistrées. Vous pourrez le déclarer de nouveau présent avant la clôture.</p>
<div class="fdc-groupe">${bouton("/equipe/absence", "Oui, le déclarer absent", "danger", { jure: jure.id, absent: "oui", confirme: "oui" })}
<a class="fdc-bouton fdc-bouton--second" href="/equipe/classement">Non, garder ses notes</a></div>`,
});

export const pageExemples = (nb) => pageEquipe({
  titre: "Remettre les exemples à zéro ?", role: "organisation",
  contenu: `<div class="fdc-message fdc-message--attention"><p>Toutes les inscriptions (${nb}), les tartes et les notes seront effacées, puis remplacées par huit participants inventés. Cette action est définitive.</p></div>
<div class="fdc-groupe">${bouton("/equipe/exemples", "Oui, tout remplacer", "danger")}
<a class="fdc-bouton fdc-bouton--second" href="/equipe/participants">Non, ne rien changer</a></div>`,
});

const detailNotes = (t, presents) => `<details class="fdc-depliant detail-notes"><summary>Notes des jurés<span class="fdc-masque"> pour la tarte n° ${t.tarte_numero}</span></summary><ul>
${jures.filter((j) => t.notes[j.id]).map((j) => {
  const n = t.notes[j.id];
  return `<li><strong>${j.nom} : ${nombre(totalJure(n))} sur 20</strong>${presents.includes(j.id) ? "" : " (juré absent, non compté)"}<br>${criteres.map((c) => `${c.nom} ${nombre(n[c.id])}`).join(", ")}<br>« ${e(n.avis)} »</li>`;
}).join("\n")}
</ul></details>`;

export function pageClassement({ tartes, etat, presents, resultat, ok }) {
  const { completes, incompletes } = resultat;
  const suivi = jures.map((j) => {
    const absent = !presents.includes(j.id);
    const faites = tartes.filter((t) => t.notes[j.id]).length;
    return `<tr><th scope="row">${j.nom}</th><td>${faites} sur ${tartes.length} ${absent ? etiquette("Absent") : etiquette(faites === tartes.length && faites ? "Terminé" : "En cours", faites === tartes.length && faites > 0)}</td>${etat.close ? "" : `<td>${!absent && faites && faites === tartes.length ? "Présent" : bouton("/equipe/absence", `${absent ? "Déclarer présent" : "Déclarer absent"}<span class="fdc-masque"> : ${j.nom}</span>`, "second", { jure: j.id, absent: absent ? "non" : "oui" })}</td>`}</tr>`;
  });
  const manque = incompletes.reduce((s, t) => s + presents.filter((j) => !t.notes[j]).length, 0);
  return pageEquipe({
    titre: "Classement", role: "organisation", chemin: "/equipe/classement",
    contenu: `${retour(ok)}
${etat.close ? `<p>${etiquette("Définitif", true)} La notation est close.</p>`
  : `<p><span class="fdc-etiquette fdc-etiquette--a-confirmer">Provisoire</span> ${!tartes.length ? "Aucune tarte n'est encore reçue." : manque ? `Il manque ${pluriel(manque, "note", "notes")} de juré pour ${pluriel(incompletes.length, "tarte", "tartes")}.` : "Toutes les notes sont là : vous pouvez clore la notation."}</p>`}
${completes.length ? `<ol class="fdc-classement">
${completes.map((t) => `<li><span class="fdc-rang${t.rang === 1 ? " fdc-rang--premier" : ""}"><span class="fdc-masque">Rang </span>${t.rang}</span><span><strong>${e(t.prenom)} ${e(t.nom)}</strong>${t.exAequo ? ", ex æquo" : ""}<br>N° ${t.tarte_numero}, ${e(t.tarte_nom)}${t.departageAuGout ? `<br><span class="fdc-aide">Départagé au goût : ${nombre(t.moyennes.gout)} sur 8</span>` : ""}</span><span class="fdc-nombre"><span class="fdc-masque">Note : </span>${nombre(t.moyenne)} sur 20</span>${detailNotes(t, presents)}</li>`).join("\n")}
</ol>` : tartes.length ? "<p>Aucune tarte n'a encore toutes ses notes.</p>" : ""}
${incompletes.length ? `<section class="fdc-pile"><h2 class="titre-2">Pas encore classées</h2><ul class="liste">${incompletes.map((t) => `<li>N° ${t.tarte_numero}, ${e(t.tarte_nom)} : attend ${presents.filter((j) => !t.notes[j]).map(nomJure).join(", ")}</li>`).join("")}</ul></section>` : ""}
<section class="fdc-pile"><h2 class="titre-2">Avancement du jury</h2>
${tableau("t-jury", "Tartes notées par juré", ["Juré", "Tartes notées", ...(etat.close ? [] : ["Présence"])], suivi)}</section>
<section class="fdc-pile"><h2 class="titre-2">${etat.close ? "Rouvrir la notation" : "Clore la notation"}</h2>
${etat.close ? `<p class="fdc-texte">À utiliser seulement pour corriger une erreur. Le classement redeviendra provisoire.</p>${bouton("/equipe/reouverture", "Rouvrir la notation", "second")}`
  : `<p class="fdc-texte">Après la clôture, les jurés ne peuvent plus modifier leurs notes.</p>${manque || !tartes.length ? "<p><strong>Possible quand toutes les notes seront là.</strong></p>" : bouton("/equipe/cloture", "Clore la notation")}`}</section>`,
  });
}

export function pageFiches({ etat, presents, resultat }) {
  if (!etat.close)
    return pageEquipe({ titre: "Fiches des participants", role: "organisation", chemin: "/equipe/fiches",
      contenu: `<p class="fdc-texte">Les fiches seront prêtes après la clôture de la notation, quand les notes ne pourront plus changer.</p>${lienRetour("/equipe/classement", "Aller au classement")}` });
  const fiches = [...resultat.completes].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  // Ordre des avis propre à chaque tarte : il ne permet pas de deviner quel juré a écrit.
  const avis = (t) => presents
    .map((j) => [createHmac("sha256", process.env.SECRET_SESSION).update(`${t.id}.${j}`).digest("hex"), t.notes[j].avis])
    .sort(([a], [b]) => (a < b ? -1 : 1)).map(([, texte]) => texte);
  return pageEquipe({
    titre: "Fiches des participants", role: "organisation", chemin: "/equipe/fiches",
    contenu: `<p class="fdc-texte sans-impression">${pluriel(fiches.length, "fiche", "fiches")}, une par page. Pour les imprimer, utilisez la commande Imprimer de votre navigateur (Ctrl + P, ou Cmd + P sur Mac).</p>
${fiches.map((t) => `<article class="fiche fdc-pile" aria-labelledby="f${t.id}">
<span class="fdc-logo logo-fiche" role="img" aria-label="Le Four du Canal"></span>
<h2 class="titre-2" id="f${t.id}">${e(t.prenom)} ${e(t.nom)}</h2>
<p>Votre tarte : <strong>${e(t.tarte_nom)}</strong></p>
<dl class="moyennes">${criteres.map((c) => `<div><dt>${c.nom}</dt><dd>${nombre(t.moyennes[c.id])} sur ${c.bareme}</dd></div>`).join("")}<div class="somme"><dt>Note finale</dt><dd>${nombre(t.moyenne)} sur 20</dd></div></dl>
<h3 class="titre-3">Les avis du jury</h3>
${avis(t).map((a) => `<blockquote>${e(a)}</blockquote>`).join("\n")}
<p>Merci d'avoir participé.</p></article>`).join("\n")}`,
  });
}

/* Jury */

export function pageTartes({ role, tartes, etat, ok }) {
  const reste = tartes.filter((t) => !t.notee).length;
  const absent = etat.jures_absents.includes(role);
  return pageEquipe({
    titre: "Mes tartes", role, chemin: "/equipe/tartes",
    contenu: `${retour(ok)}
${absent ? message("attention", "Vous êtes déclaré absent", "Vos notes ne comptent pas. Si c'est une erreur, demandez à l'organisation de la corriger.", false)
  : etat.close ? message("attention", "La notation est close", "Vous pouvez relire vos notes, mais plus les modifier.", false)
  : `<p>${!tartes.length ? "Aucune tarte n'est encore reçue. Rechargez cette page après le dépôt." : reste ? `<strong>${pluriel(reste, "tarte", "tartes")} à noter</strong> sur ${tartes.length}.` : "Vous avez noté toutes les tartes. Merci !"}</p>`}
${tartes.length ? `<ul class="tartes">${tartes.map((t) => `<li><a href="/equipe/tartes/${t.numero}"><span class="fdc-rang"><span class="fdc-masque">Tarte numéro </span>${t.numero}</span><span class="tarte-nom">${e(t.nom)}</span>${t.notee ? etiquette("Notée", true) : etiquette("À noter")}</a></li>`).join("\n")}</ul>` : ""}`,
  });
}

export function pageNoter({ role, tarte, etat, saisie, erreurs = {} }) {
  const bloque = etat.close || etat.jures_absents.includes(role);
  const v = saisie ?? Object.fromEntries([...criteres.map((c) => [c.id, tarte[c.id] == null ? "" : nombre(tarte[c.id])]), ["avis", tarte.avis ?? ""]]);
  const total = tarte.avis == null ? null : totalJure(tarte);
  const libelles = { ...Object.fromEntries(criteres.map((c) => [c.id, c.nom])), avis: "Votre avis" };
  const note = (c) => {
    const decrit = [`${c.id}-aide`, erreurs[c.id] && `${c.id}-erreur`].filter(Boolean).join(" ");
    return `<div class="fdc-champ"><label class="fdc-libelle" for="${c.id}">${c.nom}, note sur ${c.bareme}</label>
<span class="fdc-aide" id="${c.id}-aide">${c.aide}</span>${erreurs[c.id] ? `<span class="fdc-erreur" id="${c.id}-erreur">Erreur : ${e(erreurs[c.id])}</span>` : ""}
<input class="fdc-saisie fdc-saisie--court" id="${c.id}" name="${c.id}" inputmode="decimal" autocomplete="off" value="${e(v[c.id])}" data-bareme="${c.bareme}" required${erreurs[c.id] ? ' aria-invalid="true"' : ""} aria-describedby="${decrit}"></div>`;
  };
  return pageEquipe({
    titre: `Tarte n° ${tarte.numero}`, role, prefixe: Object.keys(erreurs).length ? "Erreur : " : "", scripts: ["inscription", "total"],
    contenu: `${resumeErreurs(erreurs, libelles)}
<p class="titre-2">${e(tarte.nom)}</p>
<div class="fdc-message fdc-message--attention"><p><strong>Allergènes :</strong> ${e(tarte.allergenes)}</p><p><strong>Ingrédients :</strong> ${e(tarte.ingredients)}</p></div>
${bloque ? `${tarte.avis == null ? "<p>Vous n'avez pas noté cette tarte.</p>" : `<dl class="moyennes">${criteres.map((c) => `<div><dt>${c.nom}</dt><dd>${nombre(tarte[c.id])} sur ${c.bareme}</dd></div>`).join("")}<div class="somme"><dt>Total</dt><dd>${nombre(total)} sur 20</dd></div></dl><blockquote>${e(tarte.avis)}</blockquote>`}
<p><strong>${etat.close ? "La notation est close." : "Vous êtes déclaré absent."}</strong> Les notes ne peuvent pas être modifiées.</p>` : `<form method="post" action="/equipe/tartes/${tarte.numero}" novalidate data-envoi>
<p class="fdc-aide">Par demi-point, par exemple 6,5.</p>
${criteres.map(note).join("\n")}
<p class="total"><strong>Total : <output id="total" for="${criteres.map((c) => c.id).join(" ")}">${total == null ? "calculé à l'enregistrement" : `${nombre(total)} sur 20`}</output></strong></p>
${champTexte("avis", "Votre avis", v.avis, erreurs, "Il sera remis au participant, sans votre nom. Dites ce qui est réussi et ce qui peut être amélioré.")}
${ZONE_ENVOI}
<button class="fdc-bouton">Enregistrer mes notes</button></form>`}
${lienRetour("/equipe/tartes", "Revenir à mes tartes")}`,
  });
}

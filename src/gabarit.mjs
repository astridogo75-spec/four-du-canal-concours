import { concours } from "./concours.mjs";

const CARACTERES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const echapper = (texte) => String(texte).replace(/[&<>"']/g, (c) => CARACTERES[c]);

// Espaces insécables : « ? », « : » et « h » ne passent jamais seuls à la ligne.
const typographie = (html) =>
  html.replace(/ (?=[?!:;»])/g, "\u00a0").replace(/« /g, "«\u00a0").replace(/(\d) h\b(?: (?=\d))?/g, (t, n) => `${n}\u00a0h${t.endsWith(" ") ? "\u00a0" : ""}`);

export const lienContact = `<a class="fdc-lien" href="mailto:${concours.contact}">${concours.contact}</a>`;

export const document = ({ titre, description = "", scripts = [], corps }) => typographie(`<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${echapper(titre)}</title>
${description ? `<meta name="description" content="${echapper(description)}">\n` : ""}<meta name="robots" content="noindex">
<link rel="icon" href="/logo/symbole-clair.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">${scripts.map((nom) => `\n<script src="/${nom}.js" defer></script>`).join("")}
</head>
<body id="accueil">
${corps}
</body>
</html>
`);

export function page({ titre, description = "", contenu, script = false, accueil = false }) {
  const base = accueil ? "" : "/";
  return document({ titre, description, scripts: script ? ["inscription"] : [], corps: `<a class="fdc-bouton fdc-evitement" href="#contenu">Aller au contenu</a>
<aside class="bandeau" aria-label="Avertissement"><p class="fdc-page"><strong>Projet d'étude : ce concours est fictif.</strong> N'indiquez pas vos vraies coordonnées.</p></aside>
<header class="fdc-entete">
  <div class="fdc-page">
    <a class="fdc-logo fdc-logo--horizontal" href="${accueil ? "#accueil" : "/"}" aria-label="Le Four du Canal, accueil"></a>
    <nav class="fdc-nav" aria-label="Principale"><ul>
      <li><a class="fdc-lien fdc-lien--seul" href="${base}#concours">Le concours</a></li>
      <li><a class="fdc-lien fdc-lien--seul" href="${base}#questions">Questions</a></li>
      <li><a class="fdc-lien fdc-lien--seul" href="${base}#inscription">S'inscrire</a></li>
    </ul></nav>
  </div>
</header>
<main id="contenu" tabindex="-1">
${contenu}
</main>
${accueil ? `<div class="fdc-retour"><a href="#accueil"><span aria-hidden="true">↑</span>Haut<span class="fdc-masque"> de page</span></a></div>\n` : ""}<footer class="fdc-pied"><div class="fdc-page">
  <p><strong>Une question sur le concours ?</strong><br>${lienContact} (adresse d'exemple, qui ne reçoit aucun message)</p>
  <p>Le Four du Canal, ${concours.adresse}</p>
  <ul class="fdc-groupe liens-pied">
    <li><a class="fdc-lien fdc-lien--seul" href="/reglement">Règlement</a></li>
    <li><a class="fdc-lien fdc-lien--seul" href="/mentions#mentions">Mentions légales</a></li>
    <li><a class="fdc-lien fdc-lien--seul" href="/mentions#donnees">Vos données</a></li>
    <li><a class="fdc-lien fdc-lien--seul" href="/mentions#accessibilite">Accessibilité</a></li>
  </ul>
</div></footer>` });
}

import { concours } from "./concours.mjs";
import { page, echapper, lienContact } from "./gabarit.mjs";
import { formulaire, resumeErreurs } from "./formulaire.mjs";

// Le navigateur choisit le format et la taille les plus légers qu'il sait afficher.
function photo(nom, alt, [petite, grande], [largeur, hauteur], sizes, prioritaire = false) {
  const sources = (format) => `/photos/${nom}-${petite}.${format} ${petite}w, /photos/${nom}-${grande}.${format} ${grande}w`;
  return `<picture>
    <source type="image/avif" srcset="${sources("avif")}" sizes="${sizes}">
    <img src="/photos/${nom}-${petite}.webp" srcset="${sources("webp")}" sizes="${sizes}" width="${largeur}" height="${hauteur}" alt="${alt}"${prioritaire ? ' fetchpriority="high"' : ' loading="lazy"'}>
  </picture>`;
}

const tarte = photo("tarte", "Tarte rustique aux pommes et aux poires, à la croûte dorée", [400, 720], [720, 900], "(min-width: 48rem) 22rem, 14rem", true);
const boutique = photo("boutique", "Pâtisserie à façade verte au bord d'un canal enneigé, vitrine éclairée", [480, 960], [960, 640], "(min-width: 48rem) 33rem, 92vw");
const mains = photo("mains", "Deux mains disposent des tranches de pomme sur une pâte à tarte", [480, 960], [960, 640], "(min-width: 48rem) 33rem, 92vw");

const etapes = [
  ["Inscrivez-vous", "Remplissez le formulaire, puis notez votre numéro d'inscription."],
  ["Préparez votre tarte chez vous", "La recette est libre, tant que la tarte est sucrée et prévue pour 6 à 8 personnes."],
  ["Déposez-la à la pâtisserie", `Venez le ${concours.date}, ${concours.depot}. Vous noterez les ingrédients et les allergènes sur une fiche.`],
  ["Recevez l'avis du jury", `Les résultats sont annoncés à ${concours.resultats}. Chaque participant repart avec un avis écrit.`],
];

const questions = [
  ["Faut-il être bon pâtissier pour participer ?", "Non. Le concours s'adresse aux amateurs, et chaque participant reçoit un avis écrit pour progresser."],
  ["La participation est-elle payante ?", "Non, l'inscription est gratuite. Vous apportez seulement votre tarte."],
  ["Où et quand déposer ma tarte ?", `À la pâtisserie, ${concours.adresse}, le ${concours.date}, ${concours.depot}.`],
  ["Comment les tartes sont-elles notées ?", `Trois jurés goûtent les tartes sans savoir qui les a faites. Ils notent le goût sur 8, la cuisson et la texture sur 5, la présentation sur 4 et l'originalité sur 3. <a class="fdc-lien" href="/reglement#jury">Voir le détail des critères</a>`],
  ["Puis-je annuler mon inscription ?", `Oui, jusqu'à la veille du concours. Écrivez à ${lienContact} avec votre numéro d'inscription. Votre place sera proposée à quelqu'un d'autre.`],
  ["Peut-on venir en spectateur ?", `Oui, l'entrée est libre. Les résultats sont annoncés à ${concours.resultats}.`],
];

export const accueil = () => page({
  titre: "Concours de tartes amateur, samedi 9 janvier 2027 | Le Four du Canal",
  description: "Présentez votre plus belle tarte sucrée au jury du Four du Canal. Inscription gratuite, 20 places.",
  accueil: true,
  script: true,
  contenu: `<div class="accroche"><div class="fdc-page accroche-grille">
  <div class="fdc-pile">
    <h1 class="affiche">Votre tarte mérite un jury</h1>
    <p class="chapeau">Le Four du Canal invite les pâtissiers amateurs à présenter leur plus belle tarte sucrée.</p>
    <dl class="fdc-infos">
      <div><dt>Date</dt><dd>Samedi 9 janvier 2027</dd></div>
      <div><dt>Lieu</dt><dd>${concours.adresse}</dd></div>
      <div><dt>Places</dt><dd id="places">${concours.places} places, gratuites</dd></div>
    </dl>
    <p><a class="fdc-bouton" href="#inscription">S'inscrire au concours</a></p>
  </div>
  <div class="arche">${tarte}</div>
</div></div>

<div class="fdc-page sections">
<section id="concours" aria-labelledby="t-pourquoi">
  <div class="duo"><div class="fdc-pile fdc-texte">
    <h2 class="titre-1" id="t-pourquoi">Pourquoi ce concours</h2>
    <p>Dans le quartier, beaucoup de belles tartes ne sortent jamais de la cuisine où elles sont faites. Nous voulons les goûter, et les faire goûter.</p>
    <p>Pendant une journée, des amateurs rencontrent des professionnels et parlent avec eux de leur recette.</p>
  </div>
  <div class="fdc-illustration">${boutique}</div></div>
</section>

<section aria-labelledby="t-gains">
  <h2 class="titre-1" id="t-gains">Ce que vous y gagnez</h2>
  <ul class="gains">
    <li><h3 class="titre-3">Votre tarte en boutique</h3><p>La tarte gagnante est vendue pendant une semaine à la pâtisserie, à votre nom et avec votre accord.</p></li>
    <li><h3 class="titre-3">Un avis pour chaque participant</h3><p>Le jury écrit à chacun ce qui est réussi et ce qui peut être amélioré.</p></li>
  </ul>
</section>

<section aria-labelledby="t-etapes">
  <h2 class="titre-1" id="t-etapes">Comment ça se passe</h2>
  <div class="duo"><div class="fdc-illustration">${mains}</div>
  <ol class="etapes">
${etapes.map(([t, d]) => `    <li><h3 class="titre-3">${t}</h3><p>${d}</p></li>`).join("\n")}
  </ol></div>
</section>

<section aria-labelledby="t-conditions">
  <h2 class="titre-1" id="t-conditions">Conditions</h2>
  <ul class="fdc-texte liste">
    <li>Avoir 18 ans ou plus.</li>
    <li>Ne jamais avoir exercé la pâtisserie comme métier.</li>
    <li>Présenter une seule tarte, sucrée.</li>
    <li>S'inscrire une seule fois, à son nom.</li>
  </ul>
  <p class="fdc-texte">Les ${concours.places} places sont attribuées dans l'ordre d'arrivée, sans sélection. <a class="fdc-lien" href="/reglement">Lire le règlement complet</a></p>
</section>
</div>

<section id="inscription" class="zone-inscription" aria-labelledby="t-inscription"><div class="fdc-page">
  <h2 class="titre-1" id="t-inscription">S'inscrire au concours</h2>
  <div id="zone-formulaire">
${formulaire()}
  </div>
</div></section>

<div class="fdc-page sections">
<section id="questions" aria-labelledby="t-questions">
  <h2 class="titre-1" id="t-questions">Questions fréquentes</h2>
${questions.map(([q, r]) => `  <details class="fdc-depliant"><summary>${q}</summary><p>${r}</p></details>`).join("\n")}
</section>
</div>`,
});

const simple = (titre, contenu, options = {}) => page({
  titre: `${options.prefixe ?? ""}${titre} | Concours du Four du Canal`,
  script: options.script,
  contenu: `<div class="fdc-page page-simple fdc-pile">
<h1 class="titre-1">${echapper(titre)}</h1>
${contenu}
</div>`,
});

export const pageFormulaire = (valeurs, erreurs) =>
  simple("Inscription au concours", `${resumeErreurs(erreurs)}\n${formulaire(valeurs, erreurs)}`, { prefixe: "Erreur : ", script: true });

export const pageMessage = (titre, message) => simple(titre, `${message}
<p><a class="fdc-lien fdc-lien--seul" href="/">Revenir à la page du concours</a></p>`);

export const pagePanne = (valeurs) =>
  simple("Inscription au concours", `<div class="fdc-message fdc-message--erreur" id="resume" role="alert" tabindex="-1" autofocus>
  <h2 class="titre-3">L'inscription n'a pas été enregistrée</h2>
  <p>Le service ne répond pas. Vos réponses sont toujours là : renvoyez le formulaire dans quelques minutes.</p>
</div>
${formulaire(valeurs)}`, { prefixe: "Erreur : ", script: true });

export const pageConfirmation = (numero) => simple("Votre inscription est enregistrée", `<div class="fdc-message fdc-message--reussite">
  <p>Votre numéro d'inscription</p>
  <p class="titre-1 numero">${echapper(numero)}</p>
  <p>Notez-le ou faites une capture d'écran : aucun e-mail n'est envoyé.</p>
</div>
<h2 class="titre-2">Et maintenant ?</h2>
<ol class="fdc-texte liste">
  <li>Préparez chez vous une tarte sucrée pour 6 à 8 personnes.</li>
  <li>Déposez-la le ${concours.date}, ${concours.depot}, à la pâtisserie : ${concours.adresse}.</li>
  <li>Venez écouter les résultats à ${concours.resultats}.</li>
</ol>
<p class="fdc-texte">Un empêchement ? Écrivez à ${lienContact} avec votre numéro, jusqu'à la veille du concours.</p>
<p><a class="fdc-lien fdc-lien--seul" href="/">Revenir à la page du concours</a></p>`);

export const reglement = () => simple("Règlement du concours", `<ol class="fdc-texte liste">
  <li>Le concours est ouvert aux personnes de 18 ans ou plus qui n'ont jamais exercé la pâtisserie comme métier.</li>
  <li>L'inscription est gratuite, individuelle et limitée à ${concours.places} personnes, dans l'ordre d'arrivée. Elle ferme quand les places sont prises, et au plus tard le 8 janvier 2027 au soir.</li>
  <li>Chaque participant présente une tarte sucrée pour 6 à 8 personnes, préparée chez lui.</li>
  <li>La tarte est déposée le ${concours.date}, ${concours.depot}, à la pâtisserie.</li>
  <li>Une fiche indique le nom de la tarte, ses ingrédients et ses allergènes. Sans cette fiche, la tarte n'est pas goûtée.</li>
  <li>Le jury goûte les tartes sans connaître leur auteur. Les résultats sont annoncés à ${concours.resultats}.</li>
  <li>La tarte gagnante est vendue pendant une semaine en boutique, au nom de son auteur et avec son accord.</li>
  <li>Chaque participant reçoit l'avis écrit du jury.</li>
  <li>Un participant peut annuler jusqu'à la veille du concours en contactant la pâtisserie.</li>
</ol>
<h2 class="titre-2" id="jury">Jury et barème</h2>
<p class="fdc-texte">Trois jurés notent chaque tarte sur 20 : Claire Vasseur, cheffe pâtissière du Four du Canal ; Malik Benali, boulanger ; Jeanne Orsini, professeure de cuisine.</p>
<div class="fdc-defile fdc-texte" tabindex="0" role="region" aria-labelledby="bareme">
<table class="fdc-tableau"><caption id="bareme">Barème sur 20 points</caption>
<thead><tr><th scope="col">Critère</th><th scope="col" class="fdc-nombre">Points</th><th scope="col">Ce que le jury regarde</th></tr></thead>
<tbody>
<tr><th scope="row">Goût</th><td class="fdc-nombre">8</td><td>Équilibre des saveurs et du sucre</td></tr>
<tr><th scope="row">Cuisson et texture</th><td class="fdc-nombre">5</td><td>Pâte cuite, garniture qui se tient</td></tr>
<tr><th scope="row">Présentation</th><td class="fdc-nombre">4</td><td>Soin, régularité, envie de goûter</td></tr>
<tr><th scope="row">Originalité</th><td class="fdc-nombre">3</td><td>Idée personnelle, association réussie</td></tr>
</tbody></table></div>
<p class="fdc-texte">La note finale est la moyenne des trois jurés. En cas d'égalité, la meilleure moyenne en goût l'emporte. Si l'égalité demeure, les participants sont ex æquo.</p>
<p><a class="fdc-lien fdc-lien--seul" href="/#inscription">Aller à l'inscription</a></p>`);

export const mentions = () => simple("Mentions légales et données", `<section class="fdc-pile fdc-texte" id="mentions">
<h2 class="titre-2">Mentions légales</h2>
<p>Cette page est un projet d'étude. La pâtisserie, le concours, le règlement, le jury et les coordonnées sont inventés.</p>
<p><strong>Éditeur :</strong> Le Four du Canal, ${concours.adresse} (adresse fictive).<br><strong>Responsable de la publication :</strong> Claire Vasseur (personnage fictif).<br><strong>Contact :</strong> ${lienContact} (ne reçoit aucun message).</p>
<p><strong>Hébergeur :</strong> Netlify, Inc., 101 2nd Street, San Francisco, CA 94105, États-Unis. <a class="fdc-lien" href="https://www.netlify.com" lang="en">netlify.com</a></p>
</section>
<section class="fdc-pile fdc-texte" id="donnees">
<h2 class="titre-2">Vos données</h2>
<p>Le concours étant fictif, inscrivez uniquement des personnes et des adresses inventées.</p>
<ul class="liste">
  <li><strong>Ce qui est enregistré :</strong> prénom, nom, adresse e-mail, téléphone si vous le donnez, date d'inscription.</li>
  <li><strong>Pourquoi :</strong> organiser le concours et vous joindre. L'inscription repose sur votre participation au concours.</li>
  <li><strong>Qui les voit :</strong> l'équipe de la pâtisserie. Netlify les héberge, sans doute aux États-Unis.</li>
  <li><strong>Combien de temps :</strong> elles sont effacées un mois après le concours, début février 2027.</li>
  <li><strong>Vos droits :</strong> vous pouvez les consulter, les corriger ou les supprimer en écrivant à ${lienContact} avec votre numéro. En cas de désaccord, vous pouvez saisir la <a class="fdc-lien" href="https://www.cnil.fr/fr/plaintes">CNIL</a>.</li>
</ul>
<p>Le site n'utilise ni cookie ni mesure d'audience.</p>
</section>
<section class="fdc-pile fdc-texte" id="accessibilite">
<h2 class="titre-2">Accessibilité</h2>
<p>La page est conçue pour fonctionner au clavier, avec un texte agrandi à 200 %, en mode sombre ou contrasté, et sans JavaScript. Elle n'a pas fait l'objet d'un audit de conformité complet, ni d'un test avec un lecteur d'écran.</p>
</section>`);

export const introuvable = () => pageMessage("Page introuvable", `<p class="fdc-texte">Cette adresse n'existe pas ou n'existe plus.</p>`);

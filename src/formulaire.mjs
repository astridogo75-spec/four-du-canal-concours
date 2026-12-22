import { echapper } from "./gabarit.mjs";

const VIDE = { prenom: "", nom: "", courriel: "", telephone: "", conditions: false, reglement: false };
const LIBELLES = {
  prenom: "Prénom",
  nom: "Nom",
  courriel: "Adresse e-mail",
  telephone: "Téléphone",
  conditions: "Conditions",
  reglement: "Règlement",
};

const erreurDe = (id, erreurs) =>
  erreurs[id] ? `<span class="fdc-erreur" id="${id}-erreur">Erreur : ${echapper(erreurs[id])}</span>` : "";

export function champ(id, valeurs, erreurs, { type = "text", remplissage, aide = "", facultatif = false }) {
  const decrit = [aide && `${id}-aide`, erreurs[id] && `${id}-erreur`].filter(Boolean).join(" ");
  return `<div class="fdc-champ">
  <label class="fdc-libelle" for="${id}">${LIBELLES[id]}${facultatif ? " (facultatif)" : ""}</label>
  ${aide ? `<span class="fdc-aide" id="${id}-aide">${aide}</span>` : ""}${erreurDe(id, erreurs)}
  <input class="fdc-saisie" id="${id}" name="${id}" type="${type}" autocomplete="${remplissage}" value="${echapper(valeurs[id])}"${facultatif ? "" : " required"}${erreurs[id] ? ' aria-invalid="true"' : ""}${decrit ? ` aria-describedby="${decrit}"` : ""}>
</div>`;
}

function caseACocher(id, texte, valeurs, erreurs) {
  return `<div class="case">
  ${erreurDe(id, erreurs)}
  <label class="fdc-choix"><input type="checkbox" id="${id}" name="${id}" value="oui" required${valeurs[id] ? " checked" : ""}${erreurs[id] ? ` aria-invalid="true" aria-describedby="${id}-erreur"` : ""}> <span>${texte}</span></label>
</div>`;
}

export function resumeErreurs(erreurs, libelles = LIBELLES) {
  const liste = Object.entries(erreurs);
  if (!liste.length) return "";
  return `<div class="fdc-message fdc-message--erreur" id="resume" role="alert" tabindex="-1" autofocus aria-labelledby="resume-titre">
  <h2 class="titre-3" id="resume-titre">${liste.length === 1 ? "1 réponse à corriger" : `${liste.length} réponses à corriger`}</h2>
  <ul>
${liste.map(([id, m]) => `    <li><a class="fdc-lien" href="#${id}">${libelles[id]} : ${echapper(m)}</a></li>`).join("\n")}
  </ul>
</div>`;
}

// novalidate : c'est le serveur qui vérifie, avec nos messages, sans JavaScript.
export function formulaire(valeurs = VIDE, erreurs = {}) {
  return `<form id="formulaire" data-envoi action="/inscription" method="post" novalidate>
<p class="fdc-aide">Toutes les réponses sont obligatoires, sauf le téléphone.</p>
${champ("prenom", valeurs, erreurs, { remplissage: "given-name" })}
${champ("nom", valeurs, erreurs, { remplissage: "family-name" })}
${champ("courriel", valeurs, erreurs, { type: "email", remplissage: "email", aide: "Exemple : nom@exemple.fr" })}
${champ("telephone", valeurs, erreurs, { type: "tel", remplissage: "tel", aide: "Pour vous joindre le jour du concours", facultatif: true })}
<div class="cases">
${caseACocher("conditions", "J'ai 18 ans ou plus et je suis amateur", valeurs, erreurs)}
${caseACocher("reglement", `J'accepte le <a class="fdc-lien" href="/reglement" target="_blank">règlement (nouvel onglet)</a>`, valeurs, erreurs)}
</div>
<div class="piege" aria-hidden="true"><label>Ne remplissez pas ce champ <input name="site" tabindex="-1" autocomplete="off"></label></div>
<div id="envoi-message" role="alert"></div>
<button class="fdc-bouton" type="submit">Envoyer mon inscription</button>
</form>
<div class="mention fdc-aide">
  <p>Vos réponses servent uniquement à organiser le concours. Seule la pâtisserie les voit. Elles sont effacées un mois après le concours. <a class="fdc-lien" href="/mentions#donnees">Les consulter, les corriger ou les supprimer</a></p>
</div>`;
}

export const complet = `<div class="fdc-message fdc-message--attention">
  <h2 class="titre-3">Complet</h2>
  <p>Les 20 places sont prises. Vous pouvez venir voir les tartes et connaître les résultats à 16 h, le samedi 9 janvier 2027, à la pâtisserie.</p>
</div>`;

export const ferme = `<div class="fdc-message fdc-message--attention">
  <h2 class="titre-3">Inscriptions terminées</h2>
  <p>Les inscriptions ont fermé le 8 janvier 2027 au soir.</p>
</div>`;

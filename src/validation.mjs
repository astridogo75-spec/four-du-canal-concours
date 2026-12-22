const nettoyer = (valeur) => String(valeur ?? "").normalize("NFC").replace(/\s+/g, " ").trim();

export function lireReponses(formulaire) {
  const lire = (nom) => (typeof formulaire.get(nom) === "string" ? formulaire.get(nom) : "");
  return {
    prenom: nettoyer(lire("prenom")),
    nom: nettoyer(lire("nom")),
    courriel: nettoyer(lire("courriel")).toLowerCase(),
    telephone: nettoyer(lire("telephone")),
    conditions: lire("conditions") === "oui",
    reglement: lire("reglement") === "oui",
  };
}

const COURRIEL = /^[^\s@<>"(),;:]+@[^\s@<>"(),;:.]+(\.[^\s@<>"(),;:.]+)+$/;

function telephoneValide(numero) {
  const chiffres = numero.replace(/\D/g, "").length;
  return /^\+?[\d\s().-]+$/.test(numero) && chiffres >= 10 && chiffres <= 15;
}

// Renvoie un message par réponse à corriger, dans l'ordre du formulaire.
export function verifier(r) {
  const erreurs = {};
  if (!r.prenom) erreurs.prenom = "Écrivez votre prénom.";
  else if (r.prenom.length > 80) erreurs.prenom = "Écrivez un prénom de 80 caractères au plus.";
  if (!r.nom) erreurs.nom = "Écrivez votre nom.";
  else if (r.nom.length > 80) erreurs.nom = "Écrivez un nom de 80 caractères au plus.";
  if (r.courriel.length > 254 || !COURRIEL.test(r.courriel))
    erreurs.courriel = "Écrivez une adresse complète, comme nom@exemple.fr.";
  if (r.telephone && !telephoneValide(r.telephone))
    erreurs.telephone = "Vérifiez le numéro ou laissez le champ vide.";
  if (!r.conditions) erreurs.conditions = "Cochez cette case si vous remplissez ces conditions.";
  if (!r.reglement) erreurs.reglement = "Lisez le règlement, puis cochez cette case.";
  return erreurs;
}

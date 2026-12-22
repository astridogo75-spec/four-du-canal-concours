// Les informations du concours, écrites une seule fois. Tout est fictif.
export const concours = {
  places: 20,
  date: "samedi 9 janvier 2027",
  depot: "entre 9 h et 10 h 30",
  resultats: "16 h",
  adresse: "12 quai des Tilleuls, Villecanal",
  contact: "concours@fourducanal.example",
  // Fermeture le 8 janvier 2027 à minuit, heure de Paris.
  fermeture: new Date("2027-01-09T00:00:00+01:00"),
  // Un mois après le concours, les inscriptions sont effacées.
  effacement: new Date("2027-02-09T00:00:00+01:00"),
};

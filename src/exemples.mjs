// Huit participants inventés. Les tartes 4 et 11 ont le même total : le goût les départage.
const notes = (...lignes) =>
  Object.fromEntries(["vasseur", "benali", "orsini"].map((jure, i) => [jure, lignes[i]]));

export const exemples = [
  { prenom: "Lina", nom: "Morel", tarte: [11, "Tarte au citron et au thym", "Citron, thym, œufs, beurre, farine, sucre", "Gluten, œufs, lait"],
    notes: notes([7.5, 4, 3.5, 2, "Le citron est franc et le thym reste discret. Une très belle tarte."], [7, 4, 3.5, 2, "Pâte fine et bien cuite. Le bord pourrait être plus régulier."], [7.5, 4, 3.5, 2, "Crème lisse, acidité juste. Un peu moins de sucre irait aussi."]) },
  { prenom: "Hugo", nom: "Petit", tarte: [4, "Tatin aux coings", "Coings, beurre, sucre, farine", "Gluten, lait"],
    notes: notes([7, 4.5, 3, 2.5, "Le coing change de la pomme et tient bien à la cuisson."], [6.5, 4.5, 3.5, 2, "Caramel réussi, sans amertume. Le fond reste croustillant."], [7, 4.5, 3, 2.5, "Bonne idée. Quelques morceaux sont encore un peu fermes."]) },
  { prenom: "Inès", nom: "Caron", tarte: [7, "Tarte poire et chocolat", "Poires, chocolat noir, crème, œufs, farine, beurre", "Gluten, œufs, lait"],
    notes: notes([6, 4, 3, 2, "Un accord classique et bien mené."], [6, 3.5, 3, 2, "La poire rend un peu d'eau : égouttez-la plus longtemps."], [6.5, 4, 3, 1.5, "Le chocolat est bien dosé. Osez une épice."]) },
  { prenom: "Marc", nom: "Lefort", tarte: [16, "Tarte aux noix et au miel", "Noix, miel, crème, œufs, farine, beurre", "Gluten, œufs, lait, fruits à coque"],
    notes: notes([5.5, 3, 3, 2.5, "Le miel a du caractère, mais il domine les noix."], [6, 3, 2.5, 2.5, "Garniture généreuse. La pâte manque de cuisson au centre."], [5, 3.5, 3, 2, "Très gourmande, un peu trop sucrée pour moi."]) },
  { prenom: "Sofia", nom: "Marchand", tarte: [13, "Tarte aux pommes et au sarrasin", "Pommes, farine de sarrasin, farine de blé, beurre, sucre", "Gluten, lait"] },
  { prenom: "Paul", nom: "Renard", tarte: [19, "Tarte rustique aux prunes", "Prunes, amandes, farine, beurre, sucre", "Gluten, lait, fruits à coque"] },
  { prenom: "Nadia", nom: "Belkacem" },
  { prenom: "Théo", nom: "Girard" },
].map((p) => ({
  ...p,
  courriel: `${p.prenom}.${p.nom}@exemple.fr`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
}));

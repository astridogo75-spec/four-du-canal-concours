import { getDatabase } from "@netlify/database";
import { concours } from "../../src/concours.mjs";
import { effacerTout } from "../../src/inscriptions.mjs";

// Efface les inscriptions un mois après le concours.
export default async () => {
  if (Date.now() < concours.effacement.getTime()) return;
  console.log(`${await effacerTout(getDatabase().pool)} inscriptions effacées`);
};

// Chaque 10 février à 3 h UTC, soit 4 h à Paris.
export const config = { schedule: "0 3 10 2 *" };

import { readFile, readdir } from "node:fs/promises";
import { getDatabase } from "@netlify/database";

const DOSSIER = "netlify/database/migrations";

/** Recrée la base de test avec toutes les migrations, dans l'ordre. */
export async function preparerBase(connectionString) {
  const { pool } = getDatabase({ connectionString });
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  for (const fichier of (await readdir(DOSSIER)).sort()) await pool.query(await readFile(`${DOSSIER}/${fichier}`, "utf8"));
  return pool;
}

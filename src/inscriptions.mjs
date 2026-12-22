import { randomInt } from "node:crypto";

// Sans 0, O, 1, I ni L, pour que le numéro se recopie sans erreur.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const VERROU = 20270109;

export const FORMAT_NUMERO = /^FDC-[2-9A-HJKMNP-Z]{6}$/;

export const creerNumero = () =>
  "FDC-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function placesRestantes(pool, total) {
  const { rows } = await pool.query("SELECT count(*)::int AS prises FROM inscriptions");
  return Math.max(0, total - rows[0].prises);
}

export async function numeroExiste(pool, numero) {
  if (!FORMAT_NUMERO.test(numero)) return false;
  const { rowCount } = await pool.query("SELECT 1 FROM inscriptions WHERE numero = $1", [numero]);
  return rowCount === 1;
}

// Le verrou fait passer les inscriptions une par une : deux envois simultanés
// ne peuvent ni prendre la même dernière place, ni créer un doublon.
export async function inscrire(pool, r, total) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [VERROU]);
    const { rows } = await client.query(
      "SELECT count(*)::int AS prises, count(*) FILTER (WHERE courriel = $1)::int AS doublon FROM inscriptions",
      [r.courriel],
    );
    let resultat;
    if (rows[0].doublon) resultat = { etat: "doublon" };
    else if (rows[0].prises >= total) resultat = { etat: "complet" };
    else {
      const numero = creerNumero();
      await client.query(
        "INSERT INTO inscriptions (numero, prenom, nom, courriel, telephone) VALUES ($1, $2, $3, $4, $5)",
        [numero, r.prenom, r.nom, r.courriel, r.telephone || null],
      );
      resultat = { etat: "inscrit", numero };
    }
    await client.query("COMMIT");
    return resultat;
  } catch (erreur) {
    await client.query("ROLLBACK").catch(() => {});
    throw erreur;
  } finally {
    client.release();
  }
}

export async function effacerTout(pool) {
  await pool.query("DELETE FROM essais");
  const { rowCount } = await pool.query("DELETE FROM inscriptions");
  return rowCount;
}

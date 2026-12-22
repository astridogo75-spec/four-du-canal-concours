import { randomInt } from "node:crypto";
import { concours, criteres, jures } from "./concours.mjs";
import { VERROU, creerNumero } from "./inscriptions.mjs";
import { exemples } from "./exemples.mjs";

async function transaction(pool, action) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const resultat = await action(client);
    await client.query("COMMIT");
    return resultat;
  } catch (erreur) {
    await client.query("ROLLBACK").catch(() => {});
    throw erreur;
  } finally {
    client.release();
  }
}

// FOR SHARE : les jurés peuvent enregistrer ensemble, mais jamais pendant une clôture.
const lireEtat = async (client, verrou = "") =>
  (await client.query(`SELECT close, jures_absents FROM notation ${verrou}`)).rows[0];

export const etatNotation = (pool) => lireEtat(pool);
export const presents = (etat) => jures.map((j) => j.id).filter((id) => !etat.jures_absents.includes(id));

/* Organisation */

export const listerParticipants = async (pool) =>
  (await pool.query("SELECT id, numero, prenom, nom, courriel, telephone, tarte_numero, tarte_nom FROM inscriptions ORDER BY lower(nom), lower(prenom)")).rows;

export const lireParticipant = async (pool, id) =>
  (await pool.query("SELECT i.*, (SELECT count(*)::int FROM notes n WHERE n.inscription_id = i.id) AS nb_notes FROM inscriptions i WHERE id = $1", [id])).rows[0];

export async function corrigerCoordonnees(pool, id, r) {
  try {
    await pool.query("UPDATE inscriptions SET prenom = $2, nom = $3, courriel = $4, telephone = $5 WHERE id = $1", [id, r.prenom, r.nom, r.courriel, r.telephone || null]);
    return "corrige";
  } catch (erreur) {
    if (erreur.code === "23505") return "doublon";
    throw erreur;
  }
}

export const annulerInscription = async (pool, id) =>
  (await pool.query("DELETE FROM inscriptions WHERE id = $1 AND tarte_numero IS NULL", [id])).rowCount === 1;

export const enregistrerTarte = (pool, id, tarte) =>
  transaction(pool, async (client) => {
    if ((await lireEtat(client, "FOR UPDATE")).close) return "close";
    const { rows } = await client.query("SELECT id, tarte_numero FROM inscriptions");
    const participant = rows.find((r) => r.id === id);
    if (!participant) return "absent";
    const pris = new Set(rows.map((r) => r.tarte_numero));
    const libres = Array.from({ length: concours.places }, (_, i) => i + 1).filter((n) => !pris.has(n));
    // Tiré au hasard : l'ordre d'arrivée ne doit pas révéler l'auteur de la tarte.
    const numero = participant.tarte_numero ?? libres[randomInt(libres.length)];
    await client.query("UPDATE inscriptions SET tarte_numero = $2, tarte_nom = $3, tarte_ingredients = $4, tarte_allergenes = $5 WHERE id = $1", [id, numero, tarte.nom, tarte.ingredients, tarte.allergenes]);
    return "recue";
  });

export const annulerReception = (pool, id) =>
  transaction(pool, async (client) => {
    if ((await lireEtat(client, "FOR UPDATE")).close) return "close";
    const { rowCount } = await client.query(
      "UPDATE inscriptions SET tarte_numero = NULL, tarte_nom = NULL, tarte_ingredients = NULL, tarte_allergenes = NULL WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM notes WHERE inscription_id = $1)", [id]);
    return rowCount ? "retiree" : "notee";
  });

export async function lireTartesNotees(pool) {
  const [{ rows: tartes }, { rows: notes }] = await Promise.all([
    pool.query("SELECT id, prenom, nom, tarte_numero, tarte_nom FROM inscriptions WHERE tarte_numero IS NOT NULL ORDER BY tarte_numero"),
    pool.query("SELECT * FROM notes"),
  ]);
  return tartes.map((t) => ({ ...t, notes: Object.fromEntries(notes.filter((n) => n.inscription_id === t.id).map((n) => [n.jure, n])) }));
}

// Un juré qui a tout noté était là. S'il a noté une partie des tartes, son départ se confirme.
export const changerAbsence = (pool, jure, absent, confirme) =>
  transaction(pool, async (client) => {
    const etat = await lireEtat(client, "FOR UPDATE");
    if (etat.close) return "close";
    const absents = new Set(etat.jures_absents);
    if (absent) {
      const { rows } = await client.query(
        "SELECT count(*)::int AS tartes, count(n.jure)::int AS notees FROM inscriptions i LEFT JOIN notes n ON n.inscription_id = i.id AND n.jure = $1 WHERE i.tarte_numero IS NOT NULL", [jure]);
      if (rows[0].notees && rows[0].notees === rows[0].tartes) return "fini";
      if (rows[0].notees && !confirme) return "confirmer";
    }
    if (absent) absents.add(jure);
    else absents.delete(jure);
    if (absents.size === jures.length) return "dernier";
    await client.query("UPDATE notation SET jures_absents = $1", [[...absents]]);
    return absent ? "absent" : "present";
  });

export const clore = (pool) =>
  transaction(pool, async (client) => {
    const etat = await lireEtat(client, "FOR UPDATE");
    const attendus = presents(etat);
    const { rows } = await client.query(
      "SELECT count(DISTINCT i.id)::int AS tartes, count(n.jure)::int AS notes FROM inscriptions i LEFT JOIN notes n ON n.inscription_id = i.id AND n.jure = ANY($1) WHERE i.tarte_numero IS NOT NULL", [attendus]);
    if (!rows[0].tartes || rows[0].notes < rows[0].tartes * attendus.length) return "incomplet";
    await client.query("UPDATE notation SET close = true");
    return "close";
  });

export const rouvrir = (pool) => pool.query("UPDATE notation SET close = false");

export const remettreExemples = (pool) =>
  transaction(pool, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock($1)", [VERROU]);
    await lireEtat(client, "FOR UPDATE");
    await client.query("DELETE FROM inscriptions");
    await client.query("UPDATE notation SET close = false, jures_absents = '{}'");
    for (const p of exemples) {
      const [numero = null, nom = null, ingredients = null, allergenes = null] = p.tarte ?? [];
      const { rows } = await client.query(
        "INSERT INTO inscriptions (numero, prenom, nom, courriel, tarte_numero, tarte_nom, tarte_ingredients, tarte_allergenes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
        [creerNumero(), p.prenom, p.nom, p.courriel, numero, nom, ingredients, allergenes]);
      for (const [jure, n] of Object.entries(p.notes ?? {}))
        await client.query("INSERT INTO notes (inscription_id, jure, gout, cuisson, presentation, originalite, avis) VALUES ($1,$2,$3,$4,$5,$6,$7)", [rows[0].id, jure, ...n]);
    }
  });

/* Jury : ces requêtes ne lisent jamais le nom ni les coordonnées du participant. */

export const listerTartes = async (pool, jure) =>
  (await pool.query("SELECT i.tarte_numero AS numero, i.tarte_nom AS nom, n.jure IS NOT NULL AS notee FROM inscriptions i LEFT JOIN notes n ON n.inscription_id = i.id AND n.jure = $1 WHERE i.tarte_numero IS NOT NULL ORDER BY i.tarte_numero", [jure])).rows;

export const lireTarte = async (pool, numero, jure) =>
  (await pool.query("SELECT i.tarte_numero AS numero, i.tarte_nom AS nom, i.tarte_ingredients AS ingredients, i.tarte_allergenes AS allergenes, n.gout, n.cuisson, n.presentation, n.originalite, n.avis FROM inscriptions i LEFT JOIN notes n ON n.inscription_id = i.id AND n.jure = $2 WHERE i.tarte_numero = $1", [numero, jure])).rows[0];

export const enregistrerNotes = (pool, numero, jure, notes, avis) =>
  transaction(pool, async (client) => {
    const etat = await lireEtat(client, "FOR SHARE");
    if (etat.close) return "close";
    if (etat.jures_absents.includes(jure)) return "absent";
    const { rowCount } = await client.query(
      `INSERT INTO notes (inscription_id, jure, gout, cuisson, presentation, originalite, avis)
       SELECT id, $2, $3, $4, $5, $6, $7 FROM inscriptions WHERE tarte_numero = $1
       ON CONFLICT (inscription_id, jure) DO UPDATE SET gout = excluded.gout, cuisson = excluded.cuisson,
         presentation = excluded.presentation, originalite = excluded.originalite, avis = excluded.avis`,
      [numero, jure, ...criteres.map((c) => notes[c.id]), avis]);
    return rowCount ? "note" : "introuvable";
  });

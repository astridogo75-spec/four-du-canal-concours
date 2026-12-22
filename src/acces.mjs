import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { jures } from "./concours.mjs";

const DUREE = 12 * 3600;
const ESSAIS_MAX = 5;
const COOKIE = "fdc_acces";
const env = (nom) => process.env[nom] ?? "";
const ROLES = ["organisation", ...jures.map((j) => j.id)];

const nettoyer = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, "");
const codeDe = (role) => nettoyer(env(`CODE_${role.toUpperCase()}`));
const identiques = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export const estConfigure = () => env("SECRET_SESSION").length >= 32 && ROLES.every((r) => codeDe(r).length >= 8);

export function roleDuCode(saisie) {
  const code = nettoyer(saisie);
  return ROLES.filter((role) => identiques(code, codeDe(role)))[0];
}

// Le code fait partie de la signature : changer un code ferme les accès ouverts avec l'ancien.
const signer = (role, fin) => createHmac("sha256", env("SECRET_SESSION")).update(`${role}.${fin}.${codeDe(role)}`).digest("base64url");

const cookie = (valeur, duree) => `${COOKIE}=${valeur}; Path=/equipe; Max-Age=${duree}; HttpOnly; Secure; SameSite=Strict`;

export function ouvrir(role, maintenant = Date.now()) {
  const fin = Math.floor(maintenant / 1000) + DUREE;
  return cookie(`${role}.${fin}.${signer(role, fin)}`, DUREE);
}

export const fermer = () => cookie("", 0);

export function lireRole(entete, maintenant = Date.now()) {
  if (!estConfigure()) return undefined;
  const valeur = (entete ?? "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [role, fin, signature] = (valeur ?? "").split(".");
  if (!ROLES.includes(role) || !signature || !(Number(fin) * 1000 > maintenant)) return undefined;
  return identiques(signature, signer(role, fin)) ? role : undefined;
}

const empreinte = (ip) => createHmac("sha256", env("SECRET_SESSION")).update(`ip.${ip}`).digest("base64url");

export async function estBloque(pool, ip) {
  await pool.query("DELETE FROM essais WHERE le < now() - interval '15 minutes'");
  const { rows } = await pool.query("SELECT count(*)::int AS n FROM essais WHERE empreinte = $1", [empreinte(ip)]);
  return rows[0].n >= ESSAIS_MAX;
}

export const noterEchec = (pool, ip) => pool.query("INSERT INTO essais (empreinte) VALUES ($1)", [empreinte(ip)]);
export const oublierEchecs = (pool, ip) => pool.query("DELETE FROM essais WHERE empreinte = $1", [empreinte(ip)]);

import { getDatabase } from "@netlify/database";
import { concours } from "./concours.mjs";
import { lireReponses, verifier } from "./validation.mjs";
import { inscrire, numeroExiste, placesRestantes } from "./inscriptions.mjs";
import { complet, ferme } from "./formulaire.mjs";
import { introuvable, pageConfirmation, pageFormulaire, pageMessage, pagePanne } from "./pages.mjs";

let base;
const pool = () => (base ??= getDatabase()).pool;
const estFerme = () => Date.now() >= concours.fermeture.getTime();

const html = (corps, status = 200) =>
  new Response(corps, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy":
        "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });

export async function recevoirInscription(requete) {
  if (requete.method !== "POST") return Response.redirect(new URL("/#inscription", requete.url), 303);
  let donnees;
  try {
    donnees = await requete.formData();
  } catch {
    return html(pageMessage("Formulaire illisible", "<p>Revenez à la page du concours et recommencez.</p>"), 400);
  }
  const reponses = lireReponses(donnees);
  if (donnees.get("site")) return html(pageMessage("Inscription refusée", "<p>Le champ caché du formulaire doit rester vide. Recommencez sans le remplir.</p>"), 400);
  if (estFerme()) return html(pageMessage("Inscription au concours", ferme), 403);

  const erreurs = verifier(reponses);
  if (Object.keys(erreurs).length) return html(pageFormulaire(reponses, erreurs), 422);

  try {
    const { etat, numero } = await inscrire(pool(), reponses, concours.places);
    if (etat === "complet") return html(pageMessage("Inscription au concours", complet), 409);
    if (etat === "doublon")
      return html(
        pageFormulaire(reponses, { courriel: "Cette adresse est déjà inscrite. Écrivez-en une autre, ou contactez la pâtisserie si vous avez perdu votre numéro." }),
        409,
      );
    return Response.redirect(new URL(`/confirmation?numero=${numero}`, requete.url), 303);
  } catch (erreur) {
    // Le code suffit au diagnostic ; le détail pourrait contenir une adresse e-mail.
    console.error("Inscription impossible :", erreur.code ?? erreur.name);
    return html(pagePanne(reponses), 503);
  }
}

export async function afficherConfirmation(requete) {
  const numero = new URL(requete.url).searchParams.get("numero") ?? "";
  try {
    if (await numeroExiste(pool(), numero)) return html(pageConfirmation(numero));
    return html(introuvable(), 404);
  } catch (erreur) {
    console.error("Confirmation impossible :", erreur.code ?? erreur.name);
    return html(pageMessage("Le service ne répond pas", "<p>Rechargez cette page dans quelques minutes pour revoir votre numéro.</p>"), 503);
  }
}

export async function donnerPlaces() {
  try {
    const restantes = await placesRestantes(pool(), concours.places);
    const message = restantes === 0 ? complet : estFerme() ? ferme : undefined;
    // Le réseau de Netlify garde la réponse 30 secondes : la base est moins sollicitée.
    return Response.json({ restantes, message }, {
      headers: { "Cache-Control": "no-cache", "Netlify-CDN-Cache-Control": "public, max-age=30" },
    });
  } catch (erreur) {
    console.error("Places indisponibles :", erreur.code ?? erreur.name);
    return Response.json({ erreur: "indisponible" }, { status: 503 });
  }
}

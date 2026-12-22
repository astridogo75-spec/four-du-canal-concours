import test from "node:test";
import assert from "node:assert/strict";
import { lireReponses, verifier } from "../src/validation.mjs";
import { pageFormulaire } from "../src/pages.mjs";

const correct = { prenom: "Lina", nom: "Morel", courriel: "Lina@Exemple.fr", telephone: "", conditions: "oui", reglement: "oui" };
const lire = (modifs = {}) => lireReponses(new URLSearchParams({ ...correct, ...modifs }));

test("une inscription correcte passe, et l'adresse est mise en minuscules", () => {
  assert.deepEqual(verifier(lire()), {});
  assert.equal(lire().courriel, "lina@exemple.fr");
});

test("un formulaire vide donne un message pour chaque réponse obligatoire", () => {
  const erreurs = verifier(lireReponses(new URLSearchParams()));
  assert.deepEqual(Object.keys(erreurs), ["prenom", "nom", "courriel", "conditions", "reglement"]);
});

test("les adresses incomplètes sont refusées", () => {
  for (const courriel of ["lina", "lina@", "lina@exemple", "@exemple.fr", "li na@exemple.fr", "lina@exemple..fr"])
    assert.ok(verifier(lire({ courriel })).courriel, courriel);
});

test("le téléphone est facultatif, mais vérifié s'il est donné", () => {
  for (const telephone of ["06 12 34 56 78", "+33 6 12 34 56 78", "06.12.34.56.78"])
    assert.equal(verifier(lire({ telephone })).telephone, undefined, telephone);
  for (const telephone of ["12", "abc", "06 12 34 56 7x"]) assert.ok(verifier(lire({ telephone })).telephone, telephone);
});

test("les réponses réaffichées ne peuvent pas injecter de code", () => {
  const r = lire({ prenom: '"><script>alert(1)</script>', courriel: "faux" });
  const page = pageFormulaire(r, verifier(r));
  assert.ok(!page.includes("<script>alert"));
  assert.ok(page.includes("&quot;&gt;&lt;script&gt;"));
});

import test from "node:test";
import assert from "node:assert/strict";
import { classer, totalJure } from "../src/classement.mjs";

const n = (gout, cuisson, presentation, originalite) => ({ gout, cuisson, presentation, originalite });
const tarte = (tarte_numero, a, b, c) => ({ id: tarte_numero, tarte_numero, notes: { ...(a && { a }), ...(b && { b }), ...(c && { c }) } });
const rangs = (r) => r.completes.map((t) => [t.tarte_numero, t.rang]);

test("exemple de l'étude : 16,5, 15 et 17 donnent 16,17", () => {
  const t = tarte(1, n(6.5, 4.5, 3, 2.5), n(6, 4, 3, 2), n(7, 4.5, 3, 2.5));
  assert.deepEqual(["a", "b", "c"].map((j) => totalJure(t.notes[j])), [16.5, 15, 17]);
  assert.equal(classer([t], ["a", "b", "c"]).completes[0].moyenne.toFixed(2), "16.17");
});

test("à total égal, la meilleure moyenne en goût passe devant", () => {
  const r = classer([tarte(1, n(6, 5, 3, 2)), tarte(2, n(7, 4, 3, 2))], ["a"]);
  assert.deepEqual(rangs(r), [[2, 1], [1, 2]]);
  assert.equal(r.completes[0].departageAuGout, true);
});

test("ex æquo : même rang, et le rang suivant est sauté", () => {
  const r = classer([tarte(1, n(5, 3, 2, 1)), tarte(2, n(7, 4, 3, 2)), tarte(3, n(7, 5, 2, 2))], ["a"]);
  assert.deepEqual(rangs(r), [[2, 1], [3, 1], [1, 3]]);
  assert.deepEqual(r.completes.map((t) => t.exAequo), [true, true, false]);
});

test("les notes d'un juré absent ne comptent pas", () => {
  const tartes = [tarte(1, n(8, 5, 4, 3), n(4, 2, 2, 2), n(4, 2, 2, 2)), tarte(2, n(0, 0, 0, 0), n(5, 3, 2, 2), n(5, 3, 2, 2))];
  assert.deepEqual(rangs(classer(tartes, ["a", "b", "c"])), [[1, 1], [2, 2]]);
  const sansA = classer(tartes, ["b", "c"]);
  assert.deepEqual(rangs(sansA), [[2, 1], [1, 2]]);
  assert.equal(sansA.completes[0].moyenne, 12);
});

test("une tarte à qui il manque une note n'est pas classée", () => {
  const r = classer([tarte(1, n(5, 3, 2, 1), n(5, 3, 2, 1)), tarte(2, n(7, 4, 3, 2))], ["a", "b"]);
  assert.deepEqual(rangs(r), [[1, 1]]);
  assert.deepEqual(r.incompletes.map((t) => t.tarte_numero), [2]);
});

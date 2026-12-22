import { criteres } from "./concours.mjs";

// Les notes vont par demi-point : on calcule en nombres entiers pour comparer sans arrondi.
const demis = (note) => Math.round(Number(note) * 2);

const totalDemis = (n) => criteres.reduce((s, c) => s + demis(n[c.id]), 0);
export const totalJure = (n) => totalDemis(n) / 2;

/**
 * Classe les tartes notées par tous les jurés présents.
 * tartes : [{ id, ..., notes: { [jure]: { gout, cuisson, presentation, originalite } } }]
 */
export function classer(tartes, presents) {
  const completes = [];
  const incompletes = [];
  for (const tarte of tartes) {
    if (!presents.length || presents.some((j) => !tarte.notes[j])) {
      incompletes.push(tarte);
      continue;
    }
    const notes = presents.map((j) => tarte.notes[j]);
    completes.push({
      ...tarte,
      sommeTotal: notes.reduce((s, n) => s + totalDemis(n), 0),
      sommeGout: notes.reduce((s, n) => s + demis(n.gout), 0),
      moyenne: notes.reduce((s, n) => s + totalDemis(n), 0) / 2 / notes.length,
      moyennes: Object.fromEntries(criteres.map((c) => [c.id, notes.reduce((s, n) => s + demis(n[c.id]), 0) / 2 / notes.length])),
    });
  }
  // Même nombre de jurés pour toutes : comparer les sommes revient à comparer les moyennes.
  const comparer = (a, b) => b.sommeTotal - a.sommeTotal || b.sommeGout - a.sommeGout;
  completes.sort((a, b) => comparer(a, b) || a.tarte_numero - b.tarte_numero);
  completes.forEach((t, i) => {
    const precedente = completes[i - 1];
    t.rang = precedente && comparer(precedente, t) === 0 ? precedente.rang : i + 1;
  });
  for (const t of completes) {
    t.exAequo = completes.some((u) => u !== t && u.rang === t.rang);
    t.departageAuGout = !t.exAequo && completes.some((u) => u !== t && u.sommeTotal === t.sommeTotal);
  }
  return { completes, incompletes };
}

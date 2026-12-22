// Calcule le total pendant la saisie. Sans script, il s'affiche après l'enregistrement.
document.addEventListener("input", (evenement) => {
  if (!evenement.target.dataset?.bareme) return;
  const sortie = document.querySelector("#total");
  const notes = [...document.querySelectorAll("[data-bareme]")].map((c) => {
    const n = c.value.trim() ? Number(c.value.trim().replace(",", ".")) : NaN;
    return n >= 0 && n <= Number(c.dataset.bareme) && Number.isInteger(n * 2) ? n : NaN;
  });
  const total = notes.reduce((s, n) => s + n, 0);
  sortie.textContent = Number.isNaN(total) ? "à compléter" : `${total.toLocaleString("fr-FR")} sur 20`;
});

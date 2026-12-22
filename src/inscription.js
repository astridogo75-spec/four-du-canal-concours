// Confort seulement : sans ce script, le formulaire fonctionne de la même façon.
const places = document.querySelector("#places");
if (places) {
  fetch("/api/places")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then(({ restantes, message }) => {
      if (message) {
        places.textContent = restantes ? "Inscriptions terminées" : "Complet";
        document.querySelector("#zone-formulaire").innerHTML = message;
      } else {
        places.textContent = restantes === 1 ? "1 place restante, gratuite" : `${restantes} places restantes, gratuites`;
      }
    })
    .catch(() => {});
}

let affichee = location.pathname;

// Envoi sans quitter la page : si la connexion coupe, les réponses restent affichées.
document.addEventListener("submit", async (evenement) => {
  const form = evenement.target;
  if (form.id !== "formulaire") return;
  evenement.preventDefault();
  const bouton = form.querySelector("button");
  const zone = form.querySelector("#envoi-message");
  if (bouton.getAttribute("aria-disabled")) return;
  bouton.setAttribute("aria-disabled", "true");
  bouton.textContent = "Envoi en cours…";
  zone.textContent = "";
  try {
    const reponse = await fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)) });
    if (reponse.redirected) return location.assign(reponse.url);
    const recue = new DOMParser().parseFromString(await reponse.text(), "text/html");
    if (!recue.querySelector("main")) throw new Error("réponse inattendue");
    history.pushState(null, "", form.action);
    affichee = location.pathname;
    document.title = recue.title;
    document.body.replaceWith(recue.body);
    scrollTo(0, 0);
    (document.querySelector("#resume") ?? document.querySelector("main")).focus();
  } catch {
    zone.innerHTML = '<div class="fdc-message fdc-message--erreur"><p><strong>L\'envoi n\'a pas abouti.</strong> Vérifiez votre connexion, puis renvoyez le formulaire. Vos réponses sont toujours là.</p></div>';
    bouton.removeAttribute("aria-disabled");
    bouton.textContent = "Renvoyer mon inscription";
  }
});

// Le bouton « Précédent » du navigateur ramène à la vraie page.
addEventListener("popstate", () => {
  if (location.pathname !== affichee) location.reload();
});

// EXPAND : boutons "Voir plus / Voir moins" pour les textes tronqués (cartes et fiches).
// Un seul écouteur sur tout le document : il marche aussi pour les cartes ajoutées plus tard.
export function initExpandables() {
  document.addEventListener("click", (e) => {
    const button = e.target.closest("[data-toggle]");
    if (!button) return;
    const box = button.closest(".expandable");
    const open = box.classList.toggle("is-open");       // ajoute ou retire la classe is-open
    button.setAttribute("aria-expanded", open);          // pour les lecteurs d'écran
    button.textContent = open ? "Voir moins" : "Voir plus";
  });
}

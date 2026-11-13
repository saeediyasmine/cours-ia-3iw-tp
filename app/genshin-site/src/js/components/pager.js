// PAGER : affiche une longue liste par paliers, avec un bouton "Afficher plus".
// Le palier est calculé en LIGNES COMPLÈTES : le site lit le nombre de colonnes de la grille à l'écran
// (qui dépend de la largeur de la fenêtre) pour ne jamais s'arrêter au milieu d'une ligne.
export function createPager({ grid, rows, render, emptyText }) {
  const wrap = document.createElement("div");
  wrap.className = "more-wrap";
  wrap.innerHTML = `<button type="button" class="btn btn--ghost"></button><small></small>`;
  grid.after(wrap);
  const button = wrap.querySelector("button"), info = wrap.querySelector("small");
  let items = [], shown = 0;   // items = toute la liste filtrée, shown = combien on en a déjà dessiné

  // Nombre de colonnes actuellement affichées : on compte les colonnes calculées par le navigateur
  const perRow = () => {
    const tracks = getComputedStyle(grid).gridTemplateColumns;   // ex. "150px 150px 150px"
    return tracks && tracks !== "none" ? tracks.split(" ").length : 1;
  };

  const update = () => {
    const rest = items.length - shown;
    button.hidden = rest <= 0;
    button.textContent = `Afficher plus (${rest} restants)`;
    info.textContent = items.length ? `${shown} affichés sur ${items.length}` : "";
  };
  // Dessine le palier suivant (rows lignes) sans effacer ce qui est déjà à l'écran
  const append = () => {
    const next = items.slice(shown, shown + rows * perRow());
    grid.insertAdjacentHTML("beforeend", next.map(render).join(""));
    shown += next.length;
    update();
  };
  button.addEventListener("click", append);

  return {
    // Appelée à chaque changement de filtre : on repart du début avec la nouvelle liste
    setItems(list) {
      items = list; shown = 0; grid.innerHTML = "";
      if (!list.length) { grid.innerHTML = `<p class="empty">${emptyText}</p>`; update(); return; }
      append();
    }
  };
}

// SECTION PERSONNAGES : filtres + grille + ouverture de la fiche.
import { PERSOS } from "../../data/data.js";
import { $, debounce, includesText, countLabel, fillSelect, parseRarity } from "../utils.js";
import { PAGE_ROWS, SORT_OPTIONS, ELEMENT_LABELS, ALL_WEAPONS, ALL_RARITIES, RARITY_LABELS, elementLabel } from "../config.js";
import { icon } from "../icons.js";
import { characterCard } from "../components/cards.js";
import { openCharacter } from "../components/dialog.js";
import { createPager } from "../components/pager.js";

// État des filtres : la grille est toujours un calcul à partir de cet objet
// Chaque tri est une fonction de comparaison (a avant b si le résultat est négatif)
const byName = (a, b) => a.nom.localeCompare(b.nom, "fr");
const SORTERS = {
  [SORT_OPTIONS[0]]: byName,
  [SORT_OPTIONS[1]]: (a, b) => b.rarete - a.rarete || byName(a, b),
  [SORT_OPTIONS[2]]: (a, b) => elementLabel(a.element).localeCompare(elementLabel(b.element), "fr") || byName(a, b)
};
const state = { query: "", element: null, weapon: ALL_WEAPONS, rarity: ALL_RARITIES, sort: SORT_OPTIONS[0] };
const ui = {};

function render() {
  const rarity = parseRarity(state.rarity);
  const list = PERSOS.filter((p) =>
    (!state.element || p.element === state.element) &&
    (state.weapon === ALL_WEAPONS || p.arme === state.weapon) &&
    (!rarity || p.rarete === rarity) &&
    includesText(p.nom, state.query)).sort(SORTERS[state.sort]);
  ui.count.textContent = countLabel(list.length, PERSOS.length, "personnages");
  ui.pager.setItems(list); // le pager dessine seulement le premier palier
}

function renderChips() {
  const chip = (el, label, iconHtml = "") =>
    `<button type="button" class="chip" data-element="${el ?? ""}" aria-pressed="${state.element === el}">${iconHtml}${label}</button>`;
  ui.chips.innerHTML = chip(null, "Tous") +
    Object.keys(ELEMENT_LABELS).map((el) => chip(el, elementLabel(el), icon(el))).join("");
}

// Appelée aussi par l'accueil (clic sur un élément)
export function setElementFilter(element) { state.element = element; renderChips(); render(); }

export function initCharacters() {
  Object.assign(ui, { grid: $("#character-grid"), chips: $("#character-chips"), count: $("#character-count") });
  ui.pager = createPager({ grid: ui.grid, rows: PAGE_ROWS.characters, render: characterCard, emptyText: "Aucun personnage ne correspond à ces filtres." });
  fillSelect($("#character-weapon"), [...new Set(PERSOS.map((p) => p.arme))], ALL_WEAPONS);
  fillSelect($("#character-rarity"), RARITY_LABELS.slice(0, 2), ALL_RARITIES);
  fillSelect($("#character-sort"), SORT_OPTIONS.slice(1), SORT_OPTIONS[0]);
  renderChips(); render();

  $("#character-search").addEventListener("input", debounce((e) => { state.query = e.target.value; render(); }));
  $("#character-weapon").addEventListener("change", (e) => { state.weapon = e.target.value; render(); });
  $("#character-rarity").addEventListener("change", (e) => { state.rarity = e.target.value; render(); });
  $("#character-sort").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
  ui.chips.addEventListener("click", (e) => { const b = e.target.closest("[data-element]"); if (b) setElementFilter(b.dataset.element || null); });
  ui.grid.addEventListener("click", (e) => {
    const tile = e.target.closest(".tile");
    if (tile) openCharacter(PERSOS.find((p) => p.nom === tile.dataset.name));
  });
}

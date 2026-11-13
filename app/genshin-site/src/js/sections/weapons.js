// SECTION ARMES : recherche + filtres type et rareté, affichage par paliers.
import { ARMES } from "../../data/data.js";
import { $, debounce, includesText, countLabel, fillSelect, parseRarity } from "../utils.js";
import { PAGE_ROWS, ALL_TYPES, ALL_RARITIES, RARITY_LABELS } from "../config.js";
import { weaponCard } from "../components/cards.js";
import { createPager } from "../components/pager.js";

export function initWeapons() {
  const count = $("#weapon-count"), search = $("#weapon-search"), type = $("#weapon-type"), rarity = $("#weapon-rarity");
  const pager = createPager({ grid: $("#weapon-grid"), rows: PAGE_ROWS.weapons, render: weaponCard, emptyText: "Aucune arme ne correspond." });
  fillSelect(type, [...new Set(ARMES.map((a) => a.type))], ALL_TYPES);
  fillSelect(rarity, RARITY_LABELS, ALL_RARITIES);

  const render = () => {
    const r = parseRarity(rarity.value);
    const list = ARMES.filter((a) =>
      (type.value === ALL_TYPES || a.type === type.value) && (!r || a.rarete === r) && includesText(a.nom, search.value));
    count.textContent = countLabel(list.length, ARMES.length, "armes");
    pager.setItems(list);
  };
  search.addEventListener("input", debounce(render));
  type.addEventListener("change", render); rarity.addEventListener("change", render);
  render();
}

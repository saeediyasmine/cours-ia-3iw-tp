// SECTION ARTEFACTS : recherche par nom de set, affichage par paliers.
import { ARTEFACTS } from "../../data/data.js";
import { $, debounce, includesText, countLabel } from "../utils.js";
import { PAGE_ROWS } from "../config.js";
import { artifactCard } from "../components/cards.js";
import { createPager } from "../components/pager.js";

export function initArtifacts() {
  const count = $("#artifact-count"), search = $("#artifact-search");
  const pager = createPager({ grid: $("#artifact-grid"), rows: PAGE_ROWS.artifacts, render: artifactCard, emptyText: "Aucun set ne correspond." });
  const render = () => {
    const list = ARTEFACTS.filter((a) => includesText(a.nom, search.value));
    count.textContent = countLabel(list.length, ARTEFACTS.length, "sets");
    pager.setItems(list);
  };
  search.addEventListener("input", debounce(render));
  render();
}

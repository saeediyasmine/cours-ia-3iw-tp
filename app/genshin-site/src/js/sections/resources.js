import { LIVRES, PERSOS } from "../../data/data.js";
import { $ } from "../utils.js";
import { DAYS, PAGE_ROWS } from "../config.js";
import { bookCard } from "../components/cards.js";
import { createPager } from "../components/pager.js";

export function initResources() {
  const select = $("#resource-day");

  const pager = createPager({
    grid: $("#resource-grid"), rows: PAGE_ROWS.resources, emptyText: "Aucun livre ce jour-là.",
    render: (book) => bookCard(book, PERSOS.filter((p) => p.livre === book.nom).map((p) => p.nom))
  });
  select.innerHTML = DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join("");
  select.value = new Date().getDay();

  const render = () => pager.setItems(LIVRES.filter((b) => b.jours.includes(DAYS[Number(select.value)])));
  select.addEventListener("change", render);
  render();
}

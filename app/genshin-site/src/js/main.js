// MAIN : point d'entrée. Il ne contient aucune logique métier, il assemble les modules.
import { PERSOS, ARMES, ARTEFACTS } from "../data/data.js";
import { $, $$, hideBrokenImages } from "./utils.js";
import { ELEMENT_LABELS, elementClass, elementLabel } from "./config.js";
import { icon } from "./icons.js";
import { initExpandables } from "./components/expand.js";
import { initDialog } from "./components/dialog.js";
import { initCharacters, setElementFilter } from "./sections/characters.js";
import { initWeapons } from "./sections/weapons.js";
import { initArtifacts } from "./sections/artifacts.js";
import { initResources } from "./sections/resources.js";
import { initAssistant } from "./sections/assistant.js";

// Accueil : pastilles d'éléments + compteurs
function initHero() {
  const box = $("#hero-elements");
  box.innerHTML = Object.keys(ELEMENT_LABELS).map((el) =>
    `<button type="button" class="element-chip ${elementClass(el)}" data-element="${el}">${icon(el)}${elementLabel(el)}</button>`).join("");
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-element]");
    if (!b) return;
    setElementFilter(b.dataset.element);
    $("#personnages").scrollIntoView({ behavior: "smooth" });
  });
  $("#hero-stats").innerHTML = [[PERSOS.length, "personnages"], [ARMES.length, "armes"], [ARTEFACTS.length, "sets d'artefacts"]]
    .map(([n, label]) => `<li><strong>${n}</strong><span>${label}</span></li>`).join("");
}

// Met en surbrillance le lien du menu correspondant à la section visible
function initScrollSpy() {
  const links = $$(".nav a");
  const observer = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e) =>
      links.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${e.target.id}`)));
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => observer.observe(s));
}

// Bouton "retour en haut" : visible seulement quand on a descendu la page
function initBackToTop() {
  const button = $("#to-top");
  window.addEventListener("scroll", () => { button.hidden = window.scrollY < 700; }, { passive: true });
  button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

hideBrokenImages(); initExpandables(); initBackToTop();
initHero(); initDialog(); initCharacters(); initWeapons(); initArtifacts(); initResources(); initAssistant(); initScrollSpy();
document.body.dataset.ready = "true"; // signale à index.html que le JavaScript a bien démarré

// CARDS : fonctions qui transforment un objet de données en HTML. Aucune logique de filtre ici.
import { esc, stars } from "../utils.js";
import { icon } from "../icons.js";
import { elementClass, elementLabel } from "../config.js";

// Balise <img> : lazy, avec une liste d'URL (la première, puis les secours si elle échoue).
// referrerpolicy="no-referrer" évite que certains serveurs d'images bloquent les demandes venant d'un autre site.
export const picture = (urls = [], alt = "") => {
  if (!urls.length) return "";
  const [first, ...rest] = urls;
  return `<img src="${esc(first)}" alt="${esc(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${rest.length ? ` data-fallback="${esc(rest.join("|"))}"` : ""}>`;
};

// Tuile d'un personnage (cliquable : ouvre la fiche)
export const characterCard = (p) => `
  <button type="button" class="tile r${p.rarete} ${elementClass(p.element)}" data-name="${esc(p.nom)}">
    <span class="tile__art">
      <span class="tile__initial" aria-hidden="true">${esc(p.nom[0])}</span>
      ${picture(p.images, p.nom)}
      <span class="tile__element" title="${esc(elementLabel(p.element))}">${icon(p.element, 16)}</span>
      <span class="tile__stars" aria-label="${p.rarete} étoiles">${stars(p.rarete)}</span>
    </span>
    <span class="tile__name">${esc(p.nom)}</span>
  </button>`;

// Texte tronqué (3 lignes) avec un bouton "Voir plus" si "long" est vrai. Le comportement est dans expand.js.
export const expandable = (html, long) => `
  <div class="expandable">
    <div class="expandable__text">${html}</div>
    ${long ? `<button type="button" class="link-btn" data-toggle aria-expanded="false">Voir plus</button>` : ""}
  </div>`;

// Carte d'une arme : aperçu (nom, type, stats) puis le passif tronqué
export const weaponCard = (w) => `
  <article class="entry r${w.rarete}">
    <div class="entry__art">${icon(w.type, 34)}${picture(w.images, w.nom)}</div>
    <div>
      <h3 class="entry__title">${esc(w.nom)}</h3>
      <ul class="entry__meta">
        <li class="stars">${stars(w.rarete)}</li><li>${esc(w.type)}</li><li>ATQ ${Math.round(w.atq)}</li>${w.stat ? `<li>${esc(w.stat)}</li>` : ""}
      </ul>
      ${w.passif ? expandable(`<p class="entry__text"><strong>${esc(w.passif)}</strong> ${esc(w.effet)}</p>`, w.effet.length > 110) : ""}
    </div>
  </article>`;

// Carte d'un set d'artefacts : aperçu, puis bonus 2 et 4 pièces et liste des pièces dans la partie repliable
export const artifactCard = (a) => `
  <article class="entry r${a.rarete}">
    <div class="entry__art">${icon("Artefact", 34)}${picture(a.images, a.nom)}</div>
    <div>
      <h3 class="entry__title">${esc(a.nom)}</h3>
      <ul class="entry__meta"><li class="stars">${stars(a.rarete)}</li><li>${a.pieces.length} pièces</li></ul>
      ${expandable(`
        <p class="entry__text"><strong>2 pièces</strong> ${esc(a.bonus2)}</p>
        ${a.bonus4 ? `<p class="entry__text"><strong>4 pièces</strong> ${esc(a.bonus4)}</p>` : ""}
        <p class="entry__pieces">${a.pieces.map(esc).join(", ")}</p>`, true)}
    </div>
  </article>`;

// Carte d'un livre de talent (users = noms des personnages qui en ont besoin)
export const bookCard = (book, users) => {
  const text = users.length ? `Utile pour : ${users.join(", ")}` : "Aucun personnage associé";
  return `
  <article class="entry r3">
    <div class="entry__art">${icon("Livre", 34)}${picture(book.images, book.nom)}</div>
    <div>
      <h3 class="entry__title">${esc(book.nom)}</h3>
      <ul class="entry__meta">${book.region ? `<li>${esc(book.region)}</li>` : ""}<li>${esc(book.donjon)}</li></ul>
      ${expandable(`<p class="entry__text">${esc(text)}</p>`, text.length > 90)}
    </div>
  </article>`;
};

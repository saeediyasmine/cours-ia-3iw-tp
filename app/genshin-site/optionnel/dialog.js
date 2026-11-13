// DIALOG : fiche détaillée d'un personnage dans un <dialog> natif (gère déjà Échap et le focus).
import { LIVRES } from "../../data/data.js";
import { $, esc, stars } from "../utils.js";
import { icon } from "../icons.js";
import { picture, expandable } from "./cards.js";
import { elementClass, elementLabel } from "../config.js";

let dialog;

export function initDialog() {
  dialog = $("#character-dialog");
  // Un clic sur le fond sombre (le <dialog> lui-même) ou sur un bouton [data-close] ferme la fenêtre
  dialog.addEventListener("click", (e) => { if (e.target === dialog || e.target.closest("[data-close]")) dialog.close(); });
}

export function openCharacter(p) {
  dialog.className = `modal r${p.rarete} ${elementClass(p.element)}`;
  dialog.innerHTML = template(p);
  dialog.showModal();
  $(".modal__scroll", dialog).scrollTop = 0;
}

// Bloc "build" : affiché si on a un build, sinon un message honnête
function buildPanel(p) {
  const b = p.build;
  if (!b) return `<section class="panel"><h4 class="panel__title">Build conseillé</h4>
    ${p.profil ? `<p>Profil déduit des talents : <strong>${esc(p.profil.label)}</strong>${p.profil.signaux.length ? ` (${esc(p.profil.signaux.join(", "))})` : ""}</p>` : ""}
    <p class="note">Build détaillé pas encore renseigné. Ajoute ${esc(p.en)} dans src/data/builds.json puis lance npm run data.</p></section>`;
  return `<section class="panel"><h4 class="panel__title">Build conseillé</h4><dl class="facts">
    <dt>Rôle</dt><dd>${esc(b.role)}</dd>
    <dt>Arme</dt><dd class="with-img">${picture(b.armeImgs, "")}${esc(b.arme)}</dd>
    <dt>Artefacts</dt><dd>${esc(b.set)}</dd>
    <dt>Stats</dt><dd>${esc(b.stats)}</dd>
    <dt>Talents</dt><dd>${esc(b.talents)}</dd></dl></section>`;
}

function template(p) {
  const book = LIVRES.find((l) => l.nom === p.livre);
  return `<div class="modal__scroll">
    <button type="button" class="modal__close" data-close aria-label="Fermer">&times;</button>
    <header class="modal__hero">
      <div class="modal__portrait">${picture(p.images, p.nom)}</div>
      <div>
        <h3 class="modal__title">${esc(p.nom)}</h3>
        <p class="modal__subtitle">${esc(p.titre)}</p>
        <div class="modal__tags">
          <span class="badge">${icon(p.element, 20)}${esc(elementLabel(p.element))}</span>
          <span class="stars">${stars(p.rarete)}</span>
          <span>${icon(p.arme, 18)}</span><span>${esc(p.arme)}${p.region ? `, ${esc(p.region)}` : ""}</span>
        </div>
      </div>
    </header>
    <div class="modal__body">
      <section class="panel panel--wide">${expandable(`<p>${esc(p.description)}</p>`, p.description.length > 200)}</section>
      ${buildPanel(p)}
      <section class="panel"><h4 class="panel__title">Où trouver les ressources</h4><dl class="facts">
        <dt>Gemme</dt><dd>${esc(p.gemme)}</dd>
        <dt>Boss</dt><dd>${esc(p.boss)}</dd>
        <dt>Spécialité</dt><dd>${esc(p.specialite)}</dd>
        <dt>Monstres</dt><dd>${esc(p.monstres)}</dd>
        <dt>Livre</dt><dd class="with-img">${book ? picture(book.images, "") : ""}<span>${esc(p.livre)}${book ? `<br><small>${esc(book.jours.join(", "))} : ${esc(book.donjon)}</small>` : ""}</span></dd>
        <dt>Boss hebdo</dt><dd>${esc(p.bossHebdo)}</dd></dl></section>
      <section class="panel panel--wide"><h4 class="panel__title">Aptitudes</h4>
        <p>${p.aptitudes.map(esc).join(", ")}</p><p class="note">Stat d'ascension : ${esc(p.ascension)}</p></section>
    </div></div>`;
}

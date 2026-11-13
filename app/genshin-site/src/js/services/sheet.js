// FICHE PERSONNAGE : générée par le code à partir de data.js (aucune invention du LLM).
import { ARMES, ARTEFACTS, LIVRES } from "../../data/data.js";
import { suggestTeams } from "./teams.js";
import { icon } from "../icons.js";
import { elementLabel } from "../config.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Essaie chaque image de la liste jusqu'à en trouver une qui charge
const img = (list = [], cls = "") => list.length && list[0]
  ? `<img class="${cls}" src="${esc(list[0])}" alt="" loading="lazy" referrerpolicy="no-referrer" data-alt='${esc(JSON.stringify(list.slice(1)))}'
       onerror="const a=JSON.parse(this.dataset.alt||'[]');if(a.length){this.dataset.alt=JSON.stringify(a.slice(1));this.src=a[0]}else{this.style.display='none'}">`
  : `<div class="${cls} sheet__img-fallback" style="background: rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: center; font-size: 12px; color: #888;">Pas d'image</div>`;

// "Compétence, Ultime, Attaque normale" -> [{rang, nom}] avec le nom réel de l'aptitude
function talentOrder(p) {
  const slots = { "attaque normale": 0, competence: 1, ultime: 2 };
  return (p.build?.talents ?? "").split(",").map((t, i) => {
    const key = norm(t.trim());
    const idx = slots[key];
    return { rang: i + 1, type: t.trim(), nom: idx !== undefined ? p.aptitudes?.[idx] : "" };
  }).filter((t) => t.type);
}

// "Furina (Hydro)" -> Furina
const byName = (label, characters) => characters.find((c) => label.startsWith(`${c.nom} (`));

function teamBlock(list, label, characters, main) {
  if (!list?.length) return "";
  const t = list[0];
  const members = t.equipe.map((l) => byName(l, characters)).filter(Boolean);
  return `<li class="sheet__team">
    <strong>${label}</strong>
    <div class="sheet__members">
      ${members.map((m) => `
        <figure class="sheet__member${m.nom === main.nom ? " is-main" : ""}" data-element="${esc(m.element)}" title="${esc(m.nom)} · ${esc(m.element)}">
          ${img(m.images, "sheet__avatar")}
          <figcaption>${esc(m.nom)}</figcaption>
        </figure>`).join("")}
    </div>
    <em>${esc(t.reactions.join(", ") || "aucune réaction")}</em>
    ${t.resonances?.length ? `<small>${esc(t.resonances.join(" · "))}</small>` : ""}
  </li>`;
}

export function sheetHTML(p, characters) {
  const b = p.build;
  const weapon = b && ARMES.find((a) => a.nom === b.arme);
  const set = b && ARTEFACTS.find((a) => a.nom === b.set);
  const book = LIVRES.find((l) => l.nom === p.livre);
  const teams = suggestTeams(p.nom, characters);
  const stars = "★".repeat(p.rarete);

  function autoAlternatives(p, b) {
    const stat = ARMES.find((a) => a.nom === b.arme)?.stat;   // stat secondaire de l'arme principale
    return ARMES
        .filter((a) => a.type === p.arme && a.nom !== b.arme && a.passif)   // même type d'arme, avec un passif
        .map((a) => ({ a, s: (a.stat === stat ? 3 : 0) + a.rarete }))      // même stat secondaire d'abord, puis rareté
        .sort((x, y) => y.s - x.s)
        .slice(0, 4)
        .map((x) => x.a);
    }
    const alt = b
    ? (b.armesAlt?.length ? b.armesAlt.map((n) => ARMES.find((a) => a.nom === n)).filter(Boolean) : autoAlternatives(p, b))
    : [];
    
  const weaponBlock = !b ? `<p class="sheet__empty">Build non renseigné pour ce personnage.</p>` : `
    <div class="sheet__item">
      ${img(b.armeImgs, "sheet__icon")}
      <div><strong>${esc(b.arme)}</strong>
        ${weapon ? `<small>${weapon.rarete}★ · ATQ ${weapon.atq}${weapon.stat ? ` · ${esc(weapon.stat)}` : ""}</small>
        <p>${esc(weapon.passif)}</p>` : ""}</div>
    </div>
    ${alt.length ? `<p class="sheet__empty">${b.armesAlt?.length ? "Alternatives" : "Armes compatibles (même type et même stat)"} :</p><ul class="sheet__alts">${alt.map((a) => `<li>${img(a.images, "sheet__mini")}<span>${esc(a.nom)} <small>${a.rarete}★</small></span></li>`).join("")}</ul>` : ""}`;

  const setBlock = !set ? (b ? `<p class="sheet__empty">${esc(b.set)}</p>` : "") : `
    <div class="sheet__item">
      ${img(set.images, "sheet__icon")}
      <div><strong>${esc(set.nom)}</strong>
        <p><b>2 pièces :</b> ${esc(set.bonus2)}</p>
        <p><b>4 pièces :</b> ${esc(set.bonus4)}</p></div>
    </div>
    <div class="sheet__pieces">${set.images.slice(0, 5).map((u) => img([u], "sheet__piece")).join("")}</div>`;
  const talents = talentOrder(p);

  return `
  <article class="sheet" data-element="${esc(p.element)}">
    <header class="sheet__head">
      <div class="sheet__badge">${icon(p.element)}</div>
      <div>
        <p class="sheet__eyebrow">Fiche personnage · ${esc(elementLabel(p.element))} · ${esc(p.arme)}${p.region ? ` · ${esc(p.region)}` : ""}</p>
        <h2>${esc(p.nom)}</h2>
        <p class="sheet__title">${esc(p.titre)} <span class="sheet__stars" aria-label="${p.rarete} étoiles">${stars}</span></p>
      </div>
    </header>

    <div class="sheet__grid">
      <section class="sheet__portrait">
        ${img(p.images, "sheet__art")}
        <div class="sheet__role"><strong>${esc(b?.role ?? "Rôle non renseigné")}</strong>
          <p>${esc(p.description)}</p></div>
      </section>

      <section class="sheet__box"><h3>Arme</h3>${weaponBlock}</section>
      <section class="sheet__box"><h3>Artefacts</h3>${setBlock}
        ${b?.stats ? `<p class="sheet__stats"><b>Stats principales :</b> ${esc(b.stats)}</p>` : ""}</section>

      <section class="sheet__box"><h3>Talents à monter</h3>
        ${talents.length ? `<ol class="sheet__talents">${talents.map((t) => `<li><span>${t.rang}</span><div><strong>${esc(t.type)}</strong>${t.nom ? `<small>${esc(t.nom)}</small>` : ""}</div></li>`).join("")}</ol>`
          : `<p class="sheet__empty">Non renseigné.</p>`}
        <p class="sheet__const"><b>Constellation :</b> ${esc(p.constellation)}</p>
      </section>

      <section class="sheet__box"><h3>Farm</h3>
        <ul class="sheet__farm">
            <li><b>Livre de talent</b>${img(book?.images, "sheet__mini")}<span>${esc(p.livre)}${book ? `<small>${esc(book.jours.join(", "))} · ${esc(book.donjon)}</small>` : ""}</span></li>
            <li><b>Boss de monde</b><span>${esc(p.boss)}</span></li>
            <li><b>Boss hebdomadaire</b><span>${esc(p.bossHebdo)}</span></li>
            <li><b>Gemme</b><span>${esc(p.gemme)}</span></li>
            <li><b>Spécialité locale</b><span>${esc(p.specialite)}</span></li>
        </ul>
      </section>

      <section class="sheet__box"><h3>Synergies</h3>
        ${teams ? `<ul class="sheet__teams">${teamBlock(teams.free_to_play, "Accessible", characters, p)}${teamBlock(teams.avec_5_etoiles, "Avec 5★", characters, p)}</ul>` : ""}
        ${b?.conseil ? `<p class="sheet__tip">${esc(b.conseil)}</p>` : ""}
        <p class="sheet__note">Équipes calculées d'après les éléments et les rôles, pas un classement officiel.</p>
      </section>
    </div>
  </article>`;
}

export function openSheet(p, characters) {
  const overlay = document.createElement("div");
  overlay.className = "sheet-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", `Fiche de ${p.nom}`);
  overlay.innerHTML = `
    <div class="sheet-overlay__bar">
      <button type="button" data-print>Imprimer / PDF</button>
      <button type="button" data-close aria-label="Fermer la fiche">Fermer ×</button>
    </div>
    <div class="sheet-overlay__body">${sheetHTML(p, characters)}</div>`;
    
  const close = () => { overlay.remove(); document.removeEventListener("keydown", onKey); document.body.classList.remove("has-sheet"); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  overlay.querySelector("[data-close]").addEventListener("click", close);
  overlay.querySelector("[data-print]").addEventListener("click", () => window.print());
  document.addEventListener("keydown", onKey);
  document.body.classList.add("has-sheet");
  document.body.append(overlay);
  overlay.querySelector("[data-close]").focus();
}
import { askLLM } from "../services/llm.js";
import { unlockSound, playDone } from "../services/sound.js";
import { routeQuestion, mentionedCharacters } from "../services/answer.js";
import { openSheet } from "../services/sheet.js";
import { PERSOS, ARMES, ARTEFACTS, LIVRES } from "../../data/data.js";

const LIVRES_BY_NAME = Object.fromEntries(LIVRES.map((l) => [l.nom, l]));

const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const SYSTEM = `Tu es l'assistant du site "Carnet de Teyvat" (Genshin Impact). Réponds en français correct, en tutoyant, ton amical.
Ne raconte pas l'histoire.

RÈGLES STRICTES :
- Utilise EXCLUSIVEMENT les FICHES fournies pour donner les builds, armes, artéfacts, stats et priorités.
- N'invente jamais d'élément ou de statistique.
- INTERDICTION ABSOLUE de refuser une question sur un personnage.

RÈGLE D'ABSENCE DE FICHE (TRÈS IMPORTANT) :
- Si la fiche du personnage demandé est absente des sources fournies, tu dois UNIQUEMENT dire : "Je n'ai pas encore de fiche pour ce personnage dans mes données." 
- INTERDICTION FORMELLE d'inventer des conseils génériques, des types d'armes ou des statistiques si la fiche n'est pas explicitement sous tes yeux.

RÈGLE DE COMPARAISON ET DE CHOIX (prioritaire si l'utilisateur demande "entre X et Y" ou "lequel pull") :
- Ne fais PAS de description individuelle par personnage dans ce cas.
- NE CUMULE JAMAIS les candidats dans la même équipe.
- Compare-les par rapport aux personnages déjà possédés en vérifiant les rôles (ex: évite de mettre deux DPS principaux).
- Tranche clairement ou présente deux alternatives distinctes (Option 1 vs Option 2) en 4 à 6 lignes maximum au total.

POUR LES REQUÊTES CLASSIQUES (un seul personnage demandé) :
- Réponds en 2 à 5 lignes maximum en te basant sur sa fiche.`;
const routerState = { lastTeam: [], lastMain: null };

// Mémorise le dernier personnage cité, pour comprendre "son build"
let lastFound = [];

function findCharacters(question) {
  const q = norm(question);
  const found = PERSOS.filter((p) => {
    const names = [p.nom, p.en, ...p.nom.split(" ")].filter((n) => n.length > 3);
    return names.some((n) => q.includes(norm(n)));
  }).slice(0, 3);
  if (found.length) lastFound = found;
  return lastFound;
}

// Fiche compacte : on ne garde que l'utile (pas les images)
function ficheFor(p, question) {
  const n = norm(question);
  const wantBuild = /build|arme|artefact|\bset\b|stat|talent|stuff/.test(n);
  const wantFarm = /farm|ressource|livre|materiau|boss|gemme|donjon|ascension|\bjours?\b/.test(n);
  const wantLore = /qui est|presente|histoire|lore|description|raconte/.test(n);

  const f = { nom: p.nom, element: p.element, arme: p.arme, rarete: p.rarete, region: p.region };
  if (wantLore) { f.titre = p.titre; f.description = p.description; }
  if (wantBuild) {
    f.build = p.build
      ? { role: p.build.role, arme: p.build.arme, set: p.build.set, stats: p.build.stats, talents: p.build.talents }
      : "Pas de build renseigné pour ce personnage.";
  }
  if (wantFarm) {
    const l = LIVRES_BY_NAME[p.livre];
    f.farm = { livre: p.livre, jours: l?.jours?.join(", "), donjon: l?.donjon, boss: p.boss, bossHebdo: p.bossHebdo, gemme: p.gemme };
  }
  return { f };
}
function buildContext(question) {
  const chars = findCharacters(question).slice(0, 2);
  if (!chars.length) return `${SYSTEM}\n\nFICHES : aucun personnage reconnu dans la question.`;
  const parts = chars.map((p) => ficheFor(p, question));
  return `${SYSTEM}\n\nFICHES :\n${JSON.stringify(parts.map((x) => x.f))}`;
}

// ---------- Filtre hors sujet ----------
const plain = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, " ").trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Tout ce que le site connaît : personnages, armes, sets d'artéfacts, livres
const KNOWN_NAMES = new Set();
for (const p of PERSOS) for (const n of [p.nom, p.en, ...p.nom.split(" ")]) if (plain(n).length > 3) KNOWN_NAMES.add(plain(n));
for (const a of ARMES) if (plain(a.nom).length > 3) KNOWN_NAMES.add(plain(a.nom));
for (const a of ARTEFACTS) if (plain(a.nom).length > 3) KNOWN_NAMES.add(plain(a.nom));
for (const l of LIVRES) KNOWN_NAMES.add(plain(l.nom));

const TOPIC_WORDS = [
  "genshin", "teyvat", "hoyoverse", "paimon", "voyageur", "personnage", "perso", "build", "arme", "artefact",
  "set", "equipe", "team", "compo", "farm", "farmer", "livre", "talent", "boss", "donjon", "domaine", "ascension",
  "gemme", "constellation", "element", "pyro", "hydro", "cryo", "electro", "anemo", "geo", "dendro",
  "mondstadt", "liyue", "inazuma", "sumeru", "fontaine", "natlan", "snezhnaya", "nod krai", "resine",
  "primogemme", "voeux", "banniere", "abysse", "reaction", "vaporisation", "fonte", "surcharge", "gel",
  "fleurissement", "supraconduction", "electrocution", "dispersion", "cristallisation", "f2p", "free to play",
  "recharge", "maitrise elementaire", "crit", "sablier", "coupe", "couronne", "support", "dps", "manque", "ajouter", "remplacer", "lequel", "pull", "possede", "entre", "meilleur", "meilleure", "quel", "quelle",
];

const TOPIC_RE = new RegExp(
  `(?:^| )(?:${[...KNOWN_NAMES, ...TOPIC_WORDS].map((w) => escapeRe(plain(w))).join("|")})(?: |$)`,
);
const FOLLOW_UP_RE = /(?:^| )(?:son|sa|ses|lui|elle|il|leur|leurs|celui|celle)(?: |$)/;
const GREETING_RE = /^(?:salut|bonjour|bonsoir|coucou|hello|hey|merci|ok|super|cool)\b/;

const REFUSAL = "Je suis l'assistant du Carnet de Teyvat : je ne peux répondre qu'aux questions sur Genshin Impact (personnages, builds, armes, artéfacts, équipes, farm). Essaie par exemple : « Quel build pour Furina ? »";
const GREETING_REPLY = "Salut, voyageur ! Pose-moi une question sur un personnage, un build, une équipe ou le farm.";

function checkTopic(question) {
  const q = plain(question);
  if (TOPIC_RE.test(q)) return "ok";
  if (lastFound.length && FOLLOW_UP_RE.test(q)) return "ok"; // "et son build ?"
  if (GREETING_RE.test(q) && q.split(" ").length <= 4) return "greeting";
  return "off";
}

// Mets le chemin de ton image (ex. "src/assets/paimon.png") pour remplacer la mascotte dessinée
const MASCOT_IMG = "";

const MASCOT_SVG = `
<svg viewBox="0 0 100 100" aria-hidden="true">
  <g class="mascot__wing"><path d="M28 50 C6 34 4 62 26 62 Z" fill="#cfe6ff" stroke="#8fb8ea" stroke-width="2"/></g>
  <g class="mascot__wing mascot__wing--r"><path d="M72 50 C94 34 96 62 74 62 Z" fill="#cfe6ff" stroke="#8fb8ea" stroke-width="2"/></g>
  <circle cx="50" cy="54" r="26" fill="#f6f8ff" stroke="#c9d3ee" stroke-width="2"/>
  <path d="M50 14 l4 9 10 1 -8 7 3 10 -9 -5 -9 5 3 -10 -8 -7 10 -1z" fill="#ffd76a" stroke="#e0a928" stroke-width="1.5"/>
  <g class="mascot__eyes">
    <circle cx="41" cy="54" r="4.5" fill="#2b3a67"/><circle cx="59" cy="54" r="4.5" fill="#2b3a67"/>
    <circle cx="42.5" cy="52.5" r="1.4" fill="#fff"/><circle cx="60.5" cy="52.5" r="1.4" fill="#fff"/>
  </g>
  <path class="mascot__smile" d="M44 64 Q50 70 56 64" stroke="#2b3a67" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse class="mascot__mouth" cx="50" cy="65" rx="4.5" ry="4" fill="#2b3a67"/>
  <ellipse cx="35" cy="62" rx="4" ry="2.5" fill="#ffb6c1" opacity=".7"/><ellipse cx="65" cy="62" rx="4" ry="2.5" fill="#ffb6c1" opacity=".7"/>
</svg>`;

// Mini rendu Markdown sûr (gras, listes) : le texte est échappé avant tout
function renderMarkdown(text) {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = esc.split("\n");
  let html = "", inList = false;
  for (const raw of lines) {
    const line = raw.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    const item = line.match(/^\s*[-*•]\s+(.*)/);
    if (item) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${item[1]}</li>`;
    } else {
      if (inList) { html += "</ul>"; inList = false; }
      if (line.trim()) html += `${line}<br>`;
    }
  }
  return inList ? html + "</ul>" : html;
}

export function initAssistant() {
  const mascot = document.createElement("button");
  mascot.type = "button";
  mascot.className = "mascot";
  mascot.setAttribute("aria-label", "Ouvrir l'assistant");
  mascot.setAttribute("aria-expanded", "false");
  mascot.innerHTML = `<span class="mascot__inner">${MASCOT_IMG ? `<img src="${MASCOT_IMG}" alt="">` : MASCOT_SVG}</span>`;

  const hint = document.createElement("div");
  hint.className = "mascot__hint";
  hint.textContent = "Besoin d'aide ? Clique sur moi !";

  const panel = document.createElement("section");
  panel.className = "chat-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Assistant Genshin");
  panel.innerHTML = `
    <div class="chat-panel__head"><span>Assistant de Teyvat</span>
      <button type="button" class="chat-panel__close" aria-label="Fermer le chat">×</button></div>
    <div class="chat__log" aria-live="polite"></div>
    <form class="chat__form">
      <input class="field" type="text" placeholder="Pose une question sur Genshin…" autocomplete="off" required aria-label="Ta question">
      <button class="btn" type="submit">Envoyer</button>
    </form>`;

  document.body.append(panel, hint, mascot);

    // Elle regarde et se penche vers la souris
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let pointer = null, ticking = false;
  function lookAtPointer() {
    ticking = false;
    if (!pointer) return;
    const r = mascot.getBoundingClientRect();
    const dx = pointer.x - (r.left + r.width / 2);
    const dy = pointer.y - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const k = Math.min(dist / 250, 1);          // plus la souris est loin, plus elle regarde franchement
    const ux = dx / dist, uy = dy / dist;
    mascot.style.setProperty("--ex", (ux * 3 * k).toFixed(2));   // pupilles (unités du SVG)
    mascot.style.setProperty("--ey", (uy * 2.5 * k).toFixed(2));
    mascot.style.setProperty("--lx", `${(ux * 5 * k).toFixed(1)}px`); // le corps se décale
    mascot.style.setProperty("--ly", `${(uy * 3 * k).toFixed(1)}px`);
    mascot.style.setProperty("--rot", `${(ux * 8 * k).toFixed(1)}deg`);
    mascot.style.setProperty("--flip", dx < -40 ? "-1" : "1");   // se retourne si la souris passe à gauche
  }
  if (!reduceMotion) {
    document.addEventListener("pointermove", (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      if (!ticking) { ticking = true; requestAnimationFrame(lookAtPointer); }
    }, { passive: true });
  }

  const log = panel.querySelector(".chat__log");
  const form = panel.querySelector(".chat__form");
  const input = panel.querySelector("input");
  const button = form.querySelector("button");
  const history = [];

  const addMessage = (role, text = "") => {
    const el = document.createElement("div");
    el.className = `chat__msg chat__msg--${role}`;
    if (role === "bot") el.innerHTML = renderMarkdown(text); else el.textContent = text;
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  };

  addMessage("bot", "Salut, voyageur ! Demande-moi un build, une équipe ou où farmer les livres de talent.");

  function setOpen(open) {
    hint.classList.remove("is-visible");
    mascot.setAttribute("aria-expanded", String(open));
    if (open) {
      panel.hidden = false;
      panel.classList.add("is-opening");
      requestAnimationFrame(() => panel.classList.remove("is-opening"));
      input.focus();
    } else {
      panel.hidden = true;
      mascot.focus();
    }
  }

  mascot.addEventListener("click", () => setOpen(panel.hidden));
  panel.querySelector(".chat-panel__close").addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) setOpen(false); });

  // Petite bulle d'invitation, une seule fois
  setTimeout(() => { if (panel.hidden) hint.classList.add("is-visible"); }, 2500);
  setTimeout(() => hint.classList.remove("is-visible"), 8000);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const question = input.value.trim();
    if (!question) return;

        // Fiche personnage : générée par le code, pas par le LLM
    if (/\bfiche\b/.test(plain(question))) {
      const p = mentionedCharacters(question, PERSOS)[0] ?? PERSOS.find((c) => c.nom === routerState.lastMain);
      input.value = "";
      addMessage("user", question);
      if (!p) {
        addMessage("bot", "De quel personnage veux-tu la fiche ? Par exemple : « Crée la fiche de Furina ».");
        return;
      }
      routerState.lastMain = p.nom;
      lastFound = [p];
      unlockSound();
      addMessage("bot", `Voici la fiche de **${p.nom}**. Tu peux l'imprimer ou l'enregistrer en PDF avec le bouton en haut.`);
      openSheet(p, PERSOS);
      playDone();
      return;
    }

    // Équipes et réactions : calculées par le code (answer.js), jamais devinées par le LLM
    const computed = routeQuestion(question, PERSOS, routerState);
    if (computed) {
      unlockSound();
      input.value = "";
      addMessage("user", question);
      addMessage("bot", computed);
      history.push({ role: "user", content: question }, { role: "assistant", content: computed });
      playDone();
      mascot.classList.add("is-happy");
      setTimeout(() => mascot.classList.remove("is-happy"), 900);
      return;
    }

    const topic = checkTopic(question);
    if (topic !== "ok") {
      input.value = "";
      addMessage("user", question);
      addMessage("bot", topic === "greeting" ? GREETING_REPLY : REFUSAL);
      return;
    }

    unlockSound();
    input.value = "";
    button.disabled = true;
    mascot.classList.add("is-busy");

    addMessage("user", question);
    history.push({ role: "user", content: question });
    const messages = [{ role: "system", content: buildContext(question) }, ...history.slice(-6)]; // 6 derniers messages : le contexte du petit modèle est limité
    const bubble = addMessage("bot", "…");
    let text = "";

    let speakTimer;
    const speak = () => {
      mascot.classList.remove("is-busy");
      mascot.classList.add("is-speaking");
      clearTimeout(speakTimer);
      speakTimer = setTimeout(() => mascot.classList.remove("is-speaking"), 350); // s'arrête si le flux se tait
    };

    try {
      const answer = await askLLM(messages, (token) => {
        text += token;
        bubble.innerHTML = renderMarkdown(text);
        log.scrollTop = log.scrollHeight;
        speak();
      });
      history.push({ role: "assistant", content: answer });
      playDone();
      mascot.classList.add("is-happy");
      setTimeout(() => mascot.classList.remove("is-happy"), 900);
    } catch (err) {
      bubble.textContent = "Impossible de joindre le LLM local. Est-il bien lancé ?";
      console.error(err);
    } finally {
      button.disabled = false;
      mascot.classList.remove("is-busy");
      input.focus();
    }
  });
}
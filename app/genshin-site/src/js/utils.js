// UTILS : petites fonctions génériques, sans lien avec Genshin.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Échappe les caractères spéciaux avant d'insérer du texte dans du HTML (protection contre l'injection)
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (value = "") => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

// Compare sans tenir compte des accents ni des majuscules ("elec" trouve "Électro")
export const normalize = (text) => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const includesText = (haystack, query) => normalize(haystack).includes(normalize(query.trim()));

// Attend que l'utilisateur arrête de taper avant de lancer la fonction (évite de tout redessiner à chaque lettre)
export function debounce(fn, delay = 150) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

export const stars = (n) => "\u2605".repeat(n);
export const countLabel = (shown, total, noun) => `${shown} sur ${total} ${noun}`;
// "5 étoiles" devient 5 ; renvoie null pour l'option "Toutes raretés"
export const parseRarity = (label) => (/^\d/.test(label) ? Number(label[0]) : null);

// Remplit un <select> : première option = "tout", puis les valeurs
export function fillSelect(select, values, allLabel) {
  select.innerHTML = [allLabel, ...values].map((v) => `<option>${esc(v)}</option>`).join("");
}

// Si une image distante ne charge pas : on essaie la source suivante (data-fallback, séparées par "|"),
// et quand il n'en reste plus on retire l'image (le fond et l'initiale prennent alors le relais).
export function hideBrokenImages() {
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (img.tagName !== "IMG") return;
    const rest = (img.dataset.fallback || "").split("|").filter(Boolean);
    if (rest.length) { img.src = rest.shift(); img.dataset.fallback = rest.join("|"); }
    else img.remove();
  }, true);
}

export function playDone() {
  const ctx = new AudioContext();                    // moteur audio du navigateur
  const osc = ctx.createOscillator();                // génère une note
  const gain = ctx.createGain();                     // règle le volume
  osc.type = "sine";                                 // son doux
  osc.frequency.setValueAtTime(880, ctx.currentTime);                     // note de départ
  osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12); // monte vite
  gain.gain.setValueAtTime(0.15, ctx.currentTime);                        // volume discret
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);  // s'éteint doucement
  osc.connect(gain).connect(ctx.destination);        // branche vers les haut-parleurs
  osc.start(); osc.stop(ctx.currentTime + 0.35);
}

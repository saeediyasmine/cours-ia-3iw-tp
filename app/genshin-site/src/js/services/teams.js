// TEAMS : analyse et composition d'équipes, calculées par le CODE (jamais devinées par le LLM).
// Un petit modèle comme qwen2.5:3b se trompe sur les réactions ; ici tout est déterministe.
// Les fonctions reçoivent la liste des personnages (PERSOS) en paramètre : elles se testent sans navigateur.

// ---------- Règles du jeu (noms de réactions repris de ta version) ----------
// poids = intérêt dans une équipe (3 = très recherchée). astral = variante "astrale" si elle existe.
const REACTIONS = {
  "Pyro+Hydro": { nom: "Vaporisation", poids: 3 },
  "Pyro+Cryo": { nom: "Fonte", poids: 3 },
  "Hydro+Dendro": { nom: "Fleurissement", astral: "Sélénofleurissement", poids: 3 },
  "Electro+Dendro": { nom: "Suractivation", poids: 3 },
  "Pyro+Electro": { nom: "Surcharge", poids: 2 },
  "Hydro+Cryo": { nom: "Gel", poids: 2 },
  "Cryo+Electro": { nom: "Supraconduction", astral: "Astroconduction", poids: 2 },
  "Hydro+Electro": { nom: "Électrocution", astral: "Sélénocution", poids: 2 },
  "Pyro+Dendro": { nom: "Brûlure", poids: 1 }
};
const UTILITAIRES = {   // Anémo et Géo réagissent avec les 4 éléments "de base"
  Anemo: { nom: "Dispersion", astral: "Astrodispersion" },
  Geo: { nom: "Cristallisation", astral: "Sélénocristallisation" }
};
const BASE = ["Pyro", "Hydro", "Electro", "Cryo"];
const RESONANCES = {    // 2 personnages du même élément
  Pyro: "Résonance Pyro (+25 % ATQ)", Hydro: "Résonance Hydro (+25 % PV max)",
  Cryo: "Résonance Cryo (+15 % taux Crit sur ennemis Cryo ou gelés)", Electro: "Résonance Électro (particules d'énergie)",
  Anemo: "Résonance Anémo (endurance et recharge de compétence)", Geo: "Résonance Géo (boucliers renforcés)",
  Dendro: "Résonance Dendro (+50 Maîtrise élémentaire)"
};
// Ta liste de soutiens : elle sert de repère de rôle pour les personnages sans build.
export const SUPPORT_NAMES = [
  "Bennett", "Xiangling", "Xingqiu", "Barbara", "Kaeya", "Diona", "Fischl", "Kuki Shinobu", "Sucrose", "Noëlle", "Collei", "Kirara",
  "Kaedehara Kazuha", "Zhongli", "Furina", "Nahida", "Yelan", "Sangonomiya Kokomi", "Shogun Raiden"
];

// ---------- Outils ----------
const norm = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const supportKeys = new Set(SUPPORT_NAMES.map(norm));
export const isNamed = (p, name) => norm(p.nom) === norm(name) || (p.en && norm(p.en) === norm(name));

// Rôle simple. Ordre de priorité : le build écrit à la main, puis ta liste de soutiens, puis le profil déduit des
// textes de talents (data.js : p.profil), sinon null (inconnu). "attaquant" = principal ou secondaire, on ne sait pas lequel.
export function roleOf(p) {
  const r = norm(p.build?.role ?? "");
  if (/soigneur|bouclier|sustain/.test(r)) return "sustain";
  if (/support|buffer/.test(r)) return "support";
  if (/sub/.test(r)) return "sub";
  if (/dps/.test(r)) return "dps";
  if (supportKeys.has(norm(p.nom)) || supportKeys.has(norm(p.en ?? ""))) return "support";
  return p.profil?.role ?? null;   // "sustain", "support" ou "attaquant"
}
const AIDES = new Set(["support", "sustain", "sub"]);
export const isHelper = (p) => AIDES.has(roleOf(p));

// ---------- Analyse ----------
function analyzeMembers(members) {
  const elements = [...new Set(members.map((m) => m.element))];
  const reactions = [];
  for (let i = 0; i < elements.length; i++) for (let j = i + 1; j < elements.length; j++) {
    const r = REACTIONS[`${elements[i]}+${elements[j]}`] ?? REACTIONS[`${elements[j]}+${elements[i]}`];
    if (r) reactions.push({ nom: r.nom, astral: r.astral, elements: [elements[i], elements[j]], poids: r.poids });
  }
  const avec = BASE.filter((e) => elements.includes(e));
  for (const [el, r] of Object.entries(UTILITAIRES))
    if (elements.includes(el) && avec.length) reactions.push({ nom: r.nom, astral: r.astral, elements: [el, ...avec], poids: 1 });
  const resonances = elements.filter((el) => members.filter((m) => m.element === el).length >= 2).map((el) => RESONANCES[el]);
  if (members.length === 4 && elements.length === 4) resonances.push("Résonance à 4 éléments différents (+15 % résistances)");
  return { elements, reactions, resonances };
}

// Note d'une équipe. Ce n'est PAS un classement officiel : les vraies équipes se concentrent sur 1 ou 2 réactions.
function scoreMembers(members, analysis) {
  const roles = members.map(roleOf);
  const poids = analysis.reactions.map((r) => r.poids).sort((a, b) => b - a);
  let score = (poids[0] ?? 0) + (poids[1] ?? 0) + analysis.resonances.length * 2;   // on ne compte que les 2 meilleures réactions
  const reactifs = analysis.elements.filter((e) => BASE.includes(e)).length;
  if (reactifs === 3) score -= 2;                                                  // trop d'éléments : les réactions se gênent
  if (reactifs >= 4) score -= 5;
  if (roles.includes("dps") || roles.includes("attaquant")) score += 2;   // il faut quelqu'un qui inflige des dégâts
  if (roles.includes("sustain")) score += 2;
  const soigneurs = roles.filter((r) => r === "sustain").length;
  if (soigneurs > 1) score -= 3 * (soigneurs - 1);                       // un seul soigneur ou bouclier suffit
  if (roles.filter((r) => r === "dps").length > 1) score -= 2;
  score += Math.min(roles.filter((r) => AIDES.has(r)).length, 2) * 1.5;            // 1 à 2 soutiens, pas plus
  return score;
}
const evaluate = (members) => { const analysis = analyzeMembers(members); return { members, analysis, score: scoreMembers(members, analysis) }; };

/** Analyse une équipe donnée par des noms : réactions et résonances CALCULÉES + avertissements. */
export function analyzeTeam(names, characters) {
  const warnings = [], members = [];
  for (const name of names) {
    const c = characters.find((p) => isNamed(p, name));
    if (!c) warnings.push(`Personnage inconnu : ${name}`);
    else if (members.includes(c)) warnings.push(`${c.nom} est présent deux fois`);
    else members.push(c);
  }
  if (members.length > 4) warnings.push("Une équipe contient 4 personnages au maximum");
  else if (members.length && members.length < 4) warnings.push(`Il manque ${4 - members.length} personnage(s)`);
  return { ...analyzeMembers(members), members: members.map((m) => m.nom), warnings };
}

// Candidats : par défaut seulement des soutiens connus. Avec "pool" (personnages possédés), n'importe lequel de la liste.
function candidatesFor(characters, taken, { pool = null, only4Stars = false } = {}) {
  return characters.filter((c) => !taken.has(c.nom)
    && (pool ? pool.some((n) => isNamed(c, n)) : isHelper(c))
    && (!only4Stars || c.rarete <= 4));
}
const line = (m) => `${m.nom} (${m.element})`;
const ROLE_LABELS = { support: "soutien", sustain: "soin ou bouclier", sub: "sub-DPS", dps: "DPS", attaquant: "attaquant" };
// Texte affiché : le build si on en a un, sinon le rôle, avec la mention "déduit des talents" quand il vient du profil automatique
const roleLabel = (c) => c.build?.role ?? (!supportKeys.has(norm(c.nom)) && c.profil ? `${ROLE_LABELS[c.profil.role]} (déduit des talents)` : ROLE_LABELS[roleOf(c)] ?? "");

/** "Il me manque un personnage" : meilleurs ajouts à une équipe de 1 à 3 personnages. */
export function completeTeam(names, characters, options = {}) {
  const base = analyzeTeam(names, characters);
  if (!base.members.length || base.members.length >= 4) return [];
  const members = base.members.map((n) => characters.find((p) => p.nom === n));
  const before = new Set(base.reactions.map((r) => r.nom));
  return candidatesFor(characters, new Set(base.members), options)
    .map((c) => ({ c, e: evaluate([...members, c]) }))
    .sort((a, b) => b.e.score - a.e.score).slice(0, options.limit ?? 3)
    .map(({ c, e }) => ({
      ajout: c.nom, element: c.element, role: roleLabel(c),
      nouvellesReactions: e.analysis.reactions.map((r) => r.nom).filter((n) => !before.has(n)),
      equipe: e.members.map(line), reactions: e.analysis.reactions.map((r) => r.nom), score: e.score
    }));
}

// Recherche en faisceau : à chaque étape on garde les meilleures équipes partielles.
function beam(main, characters, options, width = 24) {
  let beams = [evaluate([main])];
  for (let step = 0; step < 3; step++) {
    const next = new Map();   // la clé évite les doublons (même équipe, autre ordre)
    for (const b of beams) {
      for (const c of candidatesFor(characters, new Set(b.members.map((m) => m.nom)), options)) {
        const members = [...b.members, c];
        const key = members.map((m) => m.nom).sort().join("|");
        if (!next.has(key)) next.set(key, evaluate(members));
      }
    }
    // Aux étapes intermédiaires on garde les "width" meilleures ; à la dernière on garde tout, pour pouvoir choisir des équipes différentes
    beams = [...next.values()].sort((a, b) => b.score - a.score).slice(0, step === 2 ? 600 : width);
  }
  return beams;
}
// Garde des équipes vraiment différentes : deux équipes ne partagent pas plus de 2 personnages (le principal compris)
function diverse(list, limit, already = []) {
  const picked = [];
  for (const e of list) {
    const names = new Set(e.members.map((m) => m.nom));
    if ([...already, ...picked].every((p) => p.members.filter((m) => names.has(m.nom)).length <= 2)) picked.push(e);
    if (picked.length === limit) break;
  }
  return picked;
}
const view = (e) => ({ equipe: e.members.map(line), reactions: e.analysis.reactions.map((r) => r.nom), resonances: e.analysis.resonances, score: e.score });

/** Équipes de 4 autour d'un personnage : une version accessible (4 étoiles) et une version avec des 5 étoiles. */
export function suggestTeams(mainName, characters, { limit = 3 } = {}) {
  const main = characters.find((p) => isNamed(p, mainName));
  if (!main) return null;
  const f2p = diverse(beam(main, characters, { only4Stars: true }), limit);
  const withFive = beam(main, characters, {}).filter((e) => e.members.some((m) => m.rarete === 5 && m !== main));
  const premium = diverse(withFive, limit, f2p);
  return { principal: line(main), free_to_play: f2p.map(view), avec_5_etoiles: premium.map(view) };
}

/** "J'ai ces personnages, quelle équipe ?" : meilleures équipes de 4 parmi une liste possédée. */
export function bestTeamsFrom(names, characters, { limit = 3 } = {}) {
  const owned = [...new Set(names)].map((n) => characters.find((p) => isNamed(p, n))).filter(Boolean).slice(0, 12);
  const teams = [];
  const pick = (start, chosen) => {
    if (chosen.length === 4) { teams.push(evaluate(chosen)); return; }
    for (let i = start; i < owned.length; i++) pick(i + 1, [...chosen, owned[i]]);
  };
  pick(0, []);
  return teams.sort((a, b) => b.score - a.score).slice(0, limit).map(view);
}
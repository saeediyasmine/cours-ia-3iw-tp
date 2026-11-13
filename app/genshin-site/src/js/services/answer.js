// ANSWER : aiguillage des questions. Les équipes et les réactions sont calculées par le CODE (teams.js) ;
// le LLM garde tout le reste (builds, farm, conversation). Renvoie du texte, ou null = "laisse le LLM répondre".
import { analyzeTeam, completeTeam, suggestTeams, bestTeamsFrom, isNamed } from "./teams.js";

const plain = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const hasWord = (q, w) => ` ${q} `.includes(` ${w} `);   // mot entier : "ayato" ne matche pas "ayatotal"

// Intentions repérées dans la question (texte sans accents)
const WANT_TEAMS = /equipe|team|compo|synergie|avec qui|jouer avec|partenaire|remplac/;
const WANT_COMPLETE = /manque|\b4e\b|4 eme|quatrieme|complet|dernier perso|dernier membre|il me faut|ajouter|ajout/;
const HAVE = /\bsi j ai\b|\bj ai\b|\bje possede\b|\bje n ai que\b|\bje n ai\b/;

// Distance d'édition : "alaitham" est à 1 faute de "alhaitham"
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Personnages cités dans la question, dans l'ordre où ils apparaissent. Nom complet d'abord, puis prénom s'il est sans ambiguïté. */
export function mentionedCharacters(question, characters, max = 12) {
  const q = plain(question), found = new Map();
  for (const p of characters) {
    const hit = [p.nom, p.en].filter(Boolean).map(plain).map((k) => ({ k, i: ` ${q} `.indexOf(` ${k} `) })).find((x) => x.i >= 0);
    if (hit) found.set(p.nom, { p, i: hit.i });
  }
  // Un seul mot du nom ("ayaka", "skirk") : accepté seulement s'il désigne UN personnage
  const tokens = new Map();
  for (const p of characters) for (const t of plain(p.nom).split(" ")) if (t.length > 3) tokens.set(t, [...(tokens.get(t) ?? []), p]);
  for (const [t, list] of tokens) {
    if (list.length === 1 && hasWord(q, t) && !found.has(list[0].nom)) found.set(list[0].nom, { p: list[0], i: ` ${q} `.indexOf(` ${t} `) });
  }
    // Mots presque identiques à un prénom unique (une faute de frappe maximum, mots de 6 lettres ou plus)
  for (const w of q.split(" ").filter((x) => x.length >= 6)) {
    for (const [t, list] of tokens) {
      if (list.length === 1 && t.length >= 6 && !found.has(list[0].nom) && !hasWord(q, t) && lev(w, t) <= 1)
        found.set(list[0].nom, { p: list[0], i: ` ${q} `.indexOf(` ${w} `) });
    }
  }
  return [...found.values()].sort((a, b) => a.i - b.i).map((x) => x.p).slice(0, max);
}

// ---------- Mise en forme (texte simple, lu par le mini rendu Markdown de l'assistant) ----------
const joinOr = (list, empty) => (list.length ? list.join(", ") : empty);
const NOTE = "Suggestions calculées d'après les éléments et les rôles connus du site, pas un classement officiel.";
const reactionsText = (a) => a.reactions.length
  ? a.reactions.map((r) => `${r.nom} (${r.elements.join(" + ")})${r.astral ? ` (version astrale : ${r.astral})` : ""}`).join(", ")
  : "aucune réaction entre ces éléments";

function completionLines(list) {
  if (!list.length) return "Aucun ajout évident avec les données du site.";
  return list.map((c) => `- **${c.ajout}** (${c.element}${c.role ? `, ${c.role}` : ""}) : ${joinOr(c.nouvellesReactions, "renforce surtout le soutien")}`).join("\n");
}

function teamReply(names, characters) {
  const a = analyzeTeam(names, characters);
  const head = `**Équipe : ${a.members.map((n) => { const p = characters.find((c) => c.nom === n); return `${n} (${p.element})`; }).join(", ")}**`;
  let text = `${head}\n- Réactions : ${reactionsText(a)}\n- Résonance : ${joinOr(a.resonances, "aucune")}`;
  if (a.members.length < 4) {
    text += `\n\nIl manque ${4 - a.members.length} personnage${a.members.length < 3 ? "s" : ""}. Meilleurs ajouts :\n${completionLines(completeTeam(a.members, characters))}`;
  }
  const unknown = a.warnings.filter((w) => w.startsWith("Personnage inconnu"));
  return `${text}${unknown.length ? `\n\n${unknown.join(". ")}.` : ""}\n\n${NOTE}`;
}

function completeReply(names, characters) {
  const a = analyzeTeam(names, characters);
  return `**Pour compléter ${a.members.join(", ")}**, meilleurs ajouts :\n${completionLines(completeTeam(a.members, characters))}\n\n${NOTE}`;
}

function suggestReply(mainName, characters) {
  const s = suggestTeams(mainName, characters);
  if (!s) return null;
  const lines = (t) => t.map((x) => `- ${x.equipe.join(" / ")} : ${joinOr(x.reactions, "aucune réaction")}`).join("\n");
  let text = `**Équipes pour ${s.principal}**\nFree to play :\n${lines(s.free_to_play)}`;
  if (s.avec_5_etoiles.length) text += `\n\nAvec des 5 étoiles :\n${lines(s.avec_5_etoiles)}`;
  return `${text}\n\n${NOTE}`;
}

function ownedReply(names, characters) {
  const best = bestTeamsFrom(names, characters);
  const lines = best.map((x) => `- ${x.equipe.join(" / ")} : ${joinOr(x.reactions, "aucune réaction")}`).join("\n");
  return `**Meilleures équipes avec tes personnages**\n${lines}\n\n${NOTE}`;
}

/**
 * Aiguille la question. "state" mémorise la dernière équipe et le dernier personnage pour comprendre
 * des suites comme "il manque un personnage" ou "et son équipe ?".
 * @returns {string|null} réponse calculée, ou null pour laisser le LLM répondre
 */

const CHOICE = /\bentre\b|lequel|laquelle|qui dois|que prendre|\bpull\b/;

function chooseReply(names, characters) {
  const options = names.slice(-2), owned = names.slice(0, -2);
  const ranked = completeTeam(owned.map((p) => p.nom), characters, { pool: options.map((p) => p.nom), limit: 2 });
  if (!ranked.length) return null;
  const [best, other] = ranked;
  const fmt = (r) => `- **${r.ajout}** (${r.element}${r.role ? `, ${r.role}` : ""}) : ${joinOr(r.reactions, "aucune réaction")}`;
  return `**Avec ${owned.map((p) => p.nom).join(" et ")}, je te conseille ${best.ajout}.**\n${fmt(best)}\n${other ? `${fmt(other)}\n` : ""}\n${NOTE}`;
}

export function routeQuestion(question, characters, state = { lastTeam: [], lastMain: null }) {
  const q = plain(question);
  const names = mentionedCharacters(question, characters);
  const teams = WANT_TEAMS.test(q), complete = WANT_COMPLETE.test(q), have = HAVE.test(q);

  if (names.length >= 3 && names.length <= 6 && CHOICE.test(q)) {
    const reply = chooseReply(names, characters);
    if (reply) return reply;
  }

  if (names.length >= 5 && (teams || have)) {            // "j'ai A B C D E, quelle équipe ?"
    state.lastTeam = [];
    return ownedReply(names.map((p) => p.nom), characters);
  }
  if (names.length >= 2 && names.length <= 4 && (teams || complete || have || /ensemble/.test(q))) {
    state.lastTeam = names.map((p) => p.nom);
    return teamReply(state.lastTeam, characters);
  }
  if (names.length === 1) {
    state.lastMain = names[0].nom;
    if (complete) { state.lastTeam = [names[0].nom]; return completeReply(state.lastTeam, characters); }
    if (teams) { state.lastTeam = [names[0].nom]; return suggestReply(names[0].nom, characters); }
    return null;
  }
  if (!names.length && q.split(" ").length <= 10) {      // suites sans nom : "il manque un personnage", "et son équipe ?"
    if (complete && state.lastTeam.length >= 1 && state.lastTeam.length <= 3) return completeReply(state.lastTeam, characters);
    if (teams && state.lastMain && /\b(son|sa|ses|lui|elle|il)\b/.test(q)) return suggestReply(state.lastMain, characters);
  }
  return null;
}

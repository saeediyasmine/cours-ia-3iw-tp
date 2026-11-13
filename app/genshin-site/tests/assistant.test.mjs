// Tests du moteur d'équipes et de l'aiguillage. Lancer avec : node --test   (Node 20.19 ou plus récent)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { analyzeTeam, completeTeam, suggestTeams, bestTeamsFrom, roleOf, isHelper } from "../src/js/services/teams.js";
import { routeQuestion, mentionedCharacters } from "../src/js/services/answer.js";

// Charge les VRAIES données du site (src/data/data.js est un module ES : on le lit comme du texte)
const exportsObj = {};
new Function("exports", fs.readFileSync(new URL("../src/data/data.js", import.meta.url), "utf8").replace(/export const (\w+) =/g, "exports.$1 ="))(exportsObj);
const { PERSOS } = exportsObj;
const names = (r) => r.reactions.map((x) => x.nom);

test("Hydro + Cryo donne le Gel, jamais la Fonte (l'erreur de l'assistant)", () => {
  const a = analyzeTeam(["Columbina", "Furina", "Skirk"], PERSOS);
  assert.ok(names(a).includes("Gel")); assert.ok(!names(a).includes("Fonte"));
});
test("Pyro + Cryo donne la Fonte, deux Hydro donnent la résonance Hydro", () => {
  assert.ok(names(analyzeTeam(["Skirk", "Bennett"], PERSOS)).includes("Fonte"));
  assert.ok(analyzeTeam(["Columbina", "Furina"], PERSOS).resonances.some((r) => r.includes("Hydro")));
});
test("noms sans accent ni majuscule, inconnus signalés, équipe incomplète signalée", () => {
  const a = analyzeTeam(["skirk", "FURINA", "Personnage Fantôme"], PERSOS);
  assert.deepEqual(a.members, ["Skirk", "Furina"]);
  assert.ok(a.warnings.some((w) => w.includes("inconnu")) && a.warnings.some((w) => w.includes("Il manque 2")));
});
test("completeTeam propose des ajouts absents de l'équipe, et respecte la liste des personnages possédés", () => {
  const r = completeTeam(["Columbina", "Furina", "Skirk"], PERSOS);
  assert.ok(r.length > 0);
  for (const t of r) { assert.equal(t.equipe.length, 4); assert.ok(!["Columbina", "Furina", "Skirk"].includes(t.ajout)); }
  assert.deepEqual(completeTeam(["Skirk", "Furina", "Columbina"], PERSOS, { pool: ["Bennett"] }).map((t) => t.ajout), ["Bennett"]);
});
test("suggestTeams : équipes de 4 distinctes autour du personnage, version sans 5 étoiles incluse", () => {
  const s = suggestTeams("Skirk", PERSOS);
  assert.ok(s.free_to_play.length > 0);
  for (const t of [...s.free_to_play, ...s.avec_5_etoiles]) { assert.equal(t.equipe.length, 4); assert.ok(t.equipe[0].startsWith("Skirk")); }
  const keys = s.free_to_play.map((t) => t.equipe.slice().sort().join()); assert.equal(new Set(keys).size, keys.length);
  const rarete = (e) => PERSOS.find((p) => e.startsWith(p.nom + " ("))?.rarete;
  for (const t of s.free_to_play) for (const m of t.equipe.slice(1)) assert.ok(rarete(m) <= 4, `${m} n'est pas 4 étoiles`);
});
test("bestTeamsFrom ne propose que des personnages possédés", () => {
  const own = ["Bennett", "Furina", "Skirk", "Xingqiu", "Sucrose", "Zhongli"];
  for (const t of bestTeamsFrom(own, PERSOS)) for (const m of t.equipe) assert.ok(own.some((n) => m.startsWith(n + " (")));
});

// ---------- Les trois questions de la capture d'écran ----------
test("question 1 : 'quelle team faire avec skirk' est calculée par le code", () => {
  const out = routeQuestion("quelle team faire avec skirk", PERSOS, { lastTeam: [], lastMain: null });
  assert.match(out, /Équipes pour Skirk/); assert.match(out, /Free to play/);
  for (const l of out.split("\n").filter((l) => l.startsWith("- "))) assert.equal(l.split(" / ").length, 4);
});
test("question 2 : 'et si j'ai columbina furina et skirk' donne le Gel et propose un 4e personnage", () => {
  const out = routeQuestion("et si j'ai columbina furina et skirk", PERSOS, { lastTeam: [], lastMain: null });
  assert.match(out, /Columbina \(Hydro\), Furina \(Hydro\), Skirk \(Cryo\)/);
  assert.match(out, /Gel \(Hydro \+ Cryo\)/); assert.doesNotMatch(out, /Fonte \(Hydro/);
  assert.match(out, /Il manque 1 personnage/); assert.match(out, /- \*\*/);
});
test("question 3 : 'il manque un personnage' se souvient de l'équipe précédente", () => {
  const state = { lastTeam: [], lastMain: null };
  routeQuestion("et si j'ai columbina furina et skirk", PERSOS, state);
  const out = routeQuestion("il manque un personnage", PERSOS, state);
  assert.match(out, /meilleurs ajouts/i); assert.match(out, /Skirk/);
  assert.equal(routeQuestion("il manque un personnage", PERSOS, { lastTeam: [], lastMain: null }), null, "sans équipe en mémoire : on laisse le LLM répondre");
});

// ---------- Ce qui doit rester au LLM ----------
test("les questions de build, de lore ou hors sujet ne sont pas aiguillées", () => {
  const s = () => ({ lastTeam: [], lastMain: null });
  assert.equal(routeQuestion("quel build pour Furina ?", PERSOS, s()), null);
  assert.equal(routeQuestion("qui est Skirk et Furina ?", PERSOS, s()), null);
  assert.equal(routeQuestion("raconte-moi une blague", PERSOS, s()), null);
});
test("un nom ambigu ('kamisato') n'est pas deviné, l'ordre des noms est conservé", () => {
  assert.deepEqual(mentionedCharacters("team avec kamisato", PERSOS), []);
  assert.deepEqual(mentionedCharacters("furina puis skirk puis bennett", PERSOS).map((p) => p.nom), ["Furina", "Skirk", "Bennett"]);
});
test("'et son équipe ?' reprend le dernier personnage cité", () => {
  const state = { lastTeam: [], lastMain: null };
  routeQuestion("quel build pour Skirk ?", PERSOS, state);
  assert.match(routeQuestion("et son équipe ?", PERSOS, state), /Équipes pour Skirk/);
});
test("plus de 4 personnages possédés : meilleures équipes parmi eux", () => {
  const out = routeQuestion("j'ai bennett furina skirk xingqiu sucrose quelle équipe", PERSOS, { lastTeam: [], lastMain: null });
  assert.match(out, /Meilleures équipes avec tes personnages/);
});

// ---------- Profils déduits des textes de talents (100 % local) ----------
test("chaque personnage a un profil déduit des talents", () => {
  assert.ok(PERSOS.every((p) => ["attaquant", "support", "sustain"].includes(p.profil?.role)));
});
test("des soigneurs sans build sont reconnus comme soutiens (Qiqi, Charlotte, Baizhu)", () => {
  for (const n of ["Qiqi", "Charlotte", "Baizhu"]) { const p = PERSOS.find((x) => x.nom === n); assert.ok(!p.build); assert.ok(isHelper(p), `${n} devrait être un soutien`); }
});
test("un attaquant n'est jamais pris pour un soutien (Hu Tao, Skirk)", () => {
  for (const n of ["Hu Tao", "Skirk"]) assert.equal(roleOf(PERSOS.find((x) => x.nom === n)), n === "Hu Tao" ? "dps" : "attaquant");
});
test("contrôle qualité : le profil automatique concorde à 85 % avec les rôles écrits à la main (hors sub-DPS)", () => {
  const known = (r) => (/soigneur|bouclier|support|buffer/i.test(r) ? "aide" : /sub/i.test(r) ? "sub" : /dps/i.test(r) ? "dps" : null);
  const rows = PERSOS.filter((p) => p.build && known(p.build.role) !== "sub");
  const ok = rows.filter((p) => (p.profil.role === "attaquant" ? "dps" : "aide") === known(p.build.role)).length;
  assert.ok(ok / rows.length >= 0.85, `accord de ${ok}/${rows.length}`);
});

test("une équipe proposée ne contient jamais deux soigneurs ou boucliers", () => {
  const sustain = (e) => PERSOS.find((p) => e.startsWith(p.nom + " (")) && roleOf(PERSOS.find((p) => e.startsWith(p.nom + " ("))) === "sustain";
  for (const main of ["Skirk", "Hu Tao", "Ganyu", "Xiao"]) {
    const s = suggestTeams(main, PERSOS);
    for (const t of [...s.free_to_play, ...s.avec_5_etoiles]) assert.ok(t.equipe.filter(sustain).length <= 1, t.equipe.join(" / "));
  }
});

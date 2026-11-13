// Génère src/data/data.js depuis la base "genshin-db" (noms et textes en français).
// Utilisation : npm install, puis npm run data
const g = require("genshin-db"), fs = require("fs"), path = require("path");
const FR = { queryLanguages: ["English", "French"], resultLanguage: "French" };   // on cherche en EN ou FR, on lit en FR
const EN = { queryLanguages: ["English", "French"], resultLanguage: "English" };
// Charge builds.js (un fichier "navigateur") pour récupérer la constante BUILDS
const BUILDS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src", "data", "builds.json"), "utf8"));
// Tables de conversion : codes internes de la base vers nos noms
const ELEM = { ELEMENT_PYRO: "Pyro", ELEMENT_HYDRO: "Hydro", ELEMENT_ANEMO: "Anemo", ELEMENT_ELECTRO: "Electro", ELEMENT_DENDRO: "Dendro", ELEMENT_CRYO: "Cryo", ELEMENT_GEO: "Geo" };
const ARME = { WEAPON_SWORD_ONE_HAND: "Épée", WEAPON_CLAYMORE: "Claymore", WEAPON_POLE: "Lance", WEAPON_BOW: "Arc", WEAPON_CATALYST: "Catalyseur" };
// Retrouve une arme / un set par nom anglais pour obtenir le nom français et l'image
const trouve = (fn, nom) => { const x = fn(nom, FR); if (!x) console.warn("INTROUVABLE :", nom); return x; };

// ----- Images : on garde PLUSIEURS sources par élément, le site essaie la suivante si une échoue -----
const ENKA = "https://enka.network/ui/";                                        // base communautaire, a les personnages récents
const clean = (list) => [...new Set(list.filter(Boolean))].map(encodeURI);       // retire les vides et les doublons
const enka = (nom) => (nom ? `${ENKA}${nom}.png` : "");
const imgsPerso = (im = {}) => clean([im.mihoyo_icon, enka(im.filename_icon), im["hoyolab-avatar"], im.hoyowiki_icon]);
const imgsArme = (im = {}) => clean([im.mihoyo_icon, im.icon, enka(im.filename_icon)]);
const imgsMat = (im = {}) => clean([im.mihoyo_icon, enka(im.filename_icon), im.icon]);   // matériaux (livres de talent)
const imgsSet = (im = {}) => clean([im.flower, enka(im.filename_flower), im.circlet, enka(im.filename_circlet), im.mihoyo_flower, im.mihoyo_circlet, im.plume]);

// ----- Profil déduit des TEXTES des talents (100 % local, aucun LLM) -----
// On lit la compétence élémentaire et l'ultime : soin pour les autres, bouclier, bonus d'équipe, regroupement ou baisse de résistance.
// Limite assumée : on sait dire "soutien" ou "attaquant", pas "DPS principal" ou "sub-DPS" (les textes ne le disent pas).
const sans = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const BONUS = "(bonus|augment|obtien|gagn|accord|octroi|confer)";
function profil(t) {
  const sk = sans([t.combat2, t.combat3].map((x) => x.description).join("\n"));
  // Soin POUR LES AUTRES : "restaure des PV" doit parler de PV (pas d'énergie, comme Raiden) et viser l'équipe
  const heal = /(soign|soin)\w*[^.\n]{0,100}(personnage|equipe|allies|membres)|(restaur|regener)\w*[^.\n]{0,60}pv[^.\n]{0,60}(personnage|equipe|allies|membres)|(personnage|equipe|allies|membres)[^.\n]{0,70}(recuper|regagn|restaur|soign)\w*[^.\n]{0,20}pv/.test(sk);
  const shield = /bouclier/.test(sk);
  const team = new RegExp(`(membres de l'equipe|tous les personnages|personnages (actifs|se trouvant|presents|dans le champ|a proximite)|allies)[^.]{0,160}${BONUS}|${BONUS}[^.]{0,120}(membres de l'equipe|tous les personnages|personnages (actifs|dans le champ|se trouvant))`).test(sk);
  // Contrôle : regrouper des ENNEMIS ou baisser LEUR résistance (pas la sienne)
  const control = /(attire|regroupe|aspire|rassemble)[^.\n]{0,60}ennemis|ennemis[^.\n]{0,60}(attire|regroupe|aspire|rassemble)/.test(sk) || /(reduit|diminue)[^.\n]{0,60}res[^.\n]{0,60}ennemis|ennemis[^.\n]{0,60}(reduit|diminue)[^.\n]{0,40}res/.test(sk);
  const signaux = [heal && "soigne l'équipe", shield && "bouclier", team && "bonus d'équipe", control && "regroupe ou affaiblit les ennemis"].filter(Boolean);
  const role = heal || shield ? "sustain" : team || control ? "support" : "attaquant";
  return { role, label: { sustain: "Soin ou bouclier", support: "Soutien", attaquant: "Attaquant (principal ou secondaire)" }[role], signaux, source: "talents" };
}

// ----- Personnages -----
const livres = {};  // livres de talent déjà rencontrés
const persos = [];
for (const nomEN of g.characters("names", { matchCategories: true, ...EN })) {
  const c = g.characters(nomEN, FR), t = g.talents(nomEN, FR);
  if (!c || !t || !t.costs || !ELEM[c.elementType]) continue;   // ignore le Voyageur (pas de coûts / pas d'élément fixe)
  const a1 = c.costs.ascend1, a2 = c.costs.ascend2, a6 = c.costs.ascend6, l2 = t.costs.lvl2, l10 = t.costs.lvl10;
  const livre = l2[1].name, m = g.materials(livre, FR);
  if (m && !livres[livre]) livres[livre] = { nom: livre, jours: m.daysOfWeek || [], donjon: m.dropDomainName || "", region: c.region || "", images: imgsMat(m.images) };
  // Certains personnages n'ont pas de région (ex. Aloy) : on prend celle du premier personnage qui en a une
  else if (m && !livres[livre].region && c.region) livres[livre].region = c.region;
  const b = BUILDS[nomEN], w = b && trouve(g.weapons, b[1]), s = b && trouve(g.artifacts, b[2]);
  persos.push({
    nom: c.name, en: nomEN, titre: c.title, element: ELEM[c.elementType], arme: ARME[c.weaponType], rarete: c.rarity,
    region: c.region || "", description: c.description, ascension: c.substatText, constellation: c.constellation,
    gemme: a6[1].name, boss: a2[2].name, specialite: a1[2].name, monstres: a1[3].name,
    livre, bossHebdo: l10[3].name, aptitudes: [t.combat1.name, t.combat2.name, t.combat3.name],
    profil: profil(t),
    images: imgsPerso(c.images),
    build: b ? { role: b[0], arme: w ? w.name : b[1], armeImgs: w ? imgsArme(w.images) : [], set: s ? s.name : b[2], stats: b[3], talents: b[4] } : null
  });
}
persos.sort((x, y) => x.nom.localeCompare(y.nom, "fr"));

// ----- Armes -----
const armes = g.weapons("names", { matchCategories: true, ...EN }).map((n) => {
  const w = g.weapons(n, FR);
  return { nom: w.name, type: ARME[w.weaponType], rarete: w.rarity, atq: w.baseAtkValue, stat: w.mainStatText || "",
    passif: w.effectName || "", effet: (w.r1 && w.r1.description) || "", images: imgsArme(w.images) };
}).filter((w) => w.type).sort((x, y) => y.rarete - x.rarete || x.nom.localeCompare(y.nom, "fr"));

// ----- Artefacts -----
const artefacts = g.artifacts("names", { matchCategories: true, ...EN }).map((n) => {
  const a = g.artifacts(n, FR), pieces = ["flower", "plume", "sands", "goblet", "circlet"].filter((k) => a[k]).map((k) => a[k].name);
  return { nom: a.name, rarete: Math.max(...a.rarityList), bonus2: a.effect2Pc || "", bonus4: a.effect4Pc || "", pieces,
    images: imgsSet(a.images) };
}).sort((x, y) => y.rarete - x.rarete || x.nom.localeCompare(y.nom, "fr"));

// ----- Écriture de src/data/data.js (module ES : on peut l'importer avec "import") -----
const out = "// FICHIER GÉNÉRÉ par tools/generate-data.js : ne le modifie pas à la main.\n" +
  `export const LIVRES = ${JSON.stringify(Object.values(livres))};\n` +
  `export const PERSOS = ${JSON.stringify(persos)};\n` +
  `export const ARMES = ${JSON.stringify(armes)};\n` +
  `export const ARTEFACTS = ${JSON.stringify(artefacts)};\n`;
fs.writeFileSync(path.join(__dirname, "..", "src", "data", "data.js"), out);
console.log(persos.length, "personnages,", armes.length, "armes,", artefacts.length, "artefacts,", Object.keys(livres).length, "livres,", persos.filter((p) => p.build).length, "builds");

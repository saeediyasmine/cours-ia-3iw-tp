# Carnet de Teyvat

Site de fan sur Genshin Impact (projet scolaire) : personnages, builds, armes, artefacts, ressources.

## Lancer le site

Les modules JavaScript (`import`) ne fonctionnent pas en double-cliquant sur `index.html`. Il faut un petit serveur local.
Garde bien l'arborescence du dossier (index.html à la racine, dossiers src et tools à côté).

1. Installe Node.js (https://nodejs.org) si ce n'est pas déjà fait.
2. Ouvre un terminal dans le dossier du projet, celui qui contient index.html.
3. Tape `npm start` (ou `node tools/serve.js`).
4. Ouvre http://localhost:5500 dans ton navigateur.

Autres options : l'extension Live Server de VS Code, ou `python -m http.server 5500`.

## Organisation

```
index.html            structure de la page
src/css/              tokens (design), base, layout, components, sections
src/js/main.js        point d'entrée, assemble les modules
src/js/config.js      constantes partagées
src/js/utils.js       fonctions génériques
src/js/icons.js       icônes SVG
src/js/components/    cartes HTML, fenêtre de détail, pager.js (par paliers), expand.js (Voir plus)
src/js/sections/      une section de la page = un fichier
src/js/services/      services externes (llm.js : ton intégration)
src/data/builds.json  builds écrits à la main (à compléter)
src/data/data.js      données générées, ne pas modifier
tools/                script de génération des données
```

## Mettre à jour les données

`npm install` puis `npm run data`. Le script lit la base `genshin-db`, ajoute les builds de `builds.json` et réécrit `src/data/data.js`.

## Intégrer le LLM

Écris ton code dans `src/js/services/llm.js` (appel au LLM) et `src/js/sections/assistant.js` (interface de chat).

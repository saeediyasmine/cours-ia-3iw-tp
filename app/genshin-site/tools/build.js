// Fabrique le dossier dist/ : une version "à plat" du site qui marche en double-cliquant sur dist/index.html.
// Principe : esbuild assemble tous les modules JS en UN fichier (app.js) et tous les @import CSS en UN fichier (style.css).
// Utilisation : npm install, puis npm run build
const esbuild = require("esbuild"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);

// 1. Un seul fichier JS classique (format iife = pas besoin de "type=module")
esbuild.buildSync({ entryPoints: [path.join(root, "src/js/main.js")], bundle: true, format: "iife", minify: true, outfile: path.join(dist, "app.js") });
// 2. Un seul fichier CSS (les @import sont résolus)
esbuild.buildSync({ entryPoints: [path.join(root, "src/css/main.css")], bundle: true, minify: true, outfile: path.join(dist, "style.css") });
// 3. L'illustration de l'accueil
fs.copyFileSync(path.join(root, "src/assets/hero.svg"), path.join(dist, "hero.svg"));
fs.copyFileSync(path.join(root, "src/assets/favicon.svg"), path.join(dist, "favicon.svg"));
// 4. index.html avec les nouveaux chemins
const html = fs.readFileSync(path.join(root, "index.html"), "utf8")
  .replace("src/css/main.css", "style.css")
  .replace("src/assets/hero.svg", "hero.svg")
  .replace("src/assets/favicon.svg", "favicon.svg")
  .replace('<script type="module" src="src/js/main.js"></script>', '<script src="app.js" defer></script>');
fs.writeFileSync(path.join(dist, "index.html"), html);
console.log("dist/ prêt : ouvre dist/index.html");

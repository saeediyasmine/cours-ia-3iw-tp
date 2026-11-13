// Petit serveur local SANS dépendance : il suffit d'avoir Node.js installé.
// Utilisation : node tools/serve.js   (ou npm start), puis ouvre http://localhost:5500
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");                  // dossier du projet
const port = Number(process.argv[2]) || 5500;
// Type MIME de chaque extension : le navigateur EXIGE text/javascript pour charger un module
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split("?")[0]);
  if (url.endsWith("/")) url += "index.html";             // "/" renvoie index.html
  const file = path.join(root, url);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end("Interdit"); } // empêche de sortir du dossier
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Introuvable : " + url); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(port, () => console.log(`Site disponible sur http://localhost:${port}  (Ctrl+C pour arrêter)`));

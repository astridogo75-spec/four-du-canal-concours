// Petit serveur pour travailler sans compte Netlify. Demande NETLIFY_DB_URL (une base Postgres locale).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { espaceEquipe } from "../src/equipe.mjs";
import { afficherConfirmation, donnerPlaces, recevoirInscription } from "../src/reponses.mjs";

const port = Number(process.env.PORT ?? 8888);
const fonctions = { "/inscription": recevoirInscription, "/confirmation": afficherConfirmation, "/api/places": donnerPlaces };
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg" };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const fonction = fonctions[url.pathname] ?? (/^\/equipe(\/|$)/.test(url.pathname) ? espaceEquipe : undefined);
  if (fonction) {
    const morceaux = [];
    for await (const m of req) morceaux.push(m);
    const corps = req.method === "POST" ? Buffer.concat(morceaux) : undefined;
    const r = await fonction(new Request(url, { method: req.method, headers: req.headers, body: corps }), { ip: req.socket.remoteAddress });
    return res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
  }
  const chemin = normalize(url.pathname === "/" ? "/index.html" : extname(url.pathname) ? url.pathname : `${url.pathname}.html`);
  try {
    const contenu = await readFile(join("dist", chemin));
    res.writeHead(200, { "Content-Type": types[extname(chemin)] ?? "application/octet-stream" }).end(contenu);
  } catch {
    res.writeHead(404, { "Content-Type": types[".html"] }).end(await readFile("dist/404.html"));
  }
}).listen(port, () => console.log(`http://localhost:${port}`));

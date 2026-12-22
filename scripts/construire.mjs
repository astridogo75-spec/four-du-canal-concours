import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { accueil, introuvable, mentions, reglement } from "../src/pages.mjs";

await rm("dist", { recursive: true, force: true });
await mkdir("dist");
await cp("statique", "dist", { recursive: true });
for (const nom of ["inscription", "total"]) await cp(`src/${nom}.js`, `dist/${nom}.js`);
const feuilles = ["design-system", "logo", "page"].map((nom) => readFile(`src/${nom}.css`, "utf8"));
await writeFile("dist/style.css", (await Promise.all(feuilles)).join("\n"));
for (const [nom, contenu] of Object.entries({ index: accueil(), reglement: reglement(), mentions: mentions(), 404: introuvable() }))
  await writeFile(`dist/${nom}.html`, contenu);
console.log("Pages construites dans dist/");

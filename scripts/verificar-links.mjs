// Confere se todo link e arquivo interno do site gerado existe.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const raiz = "out";
const base = process.env.BASE_PATH ?? "";
const paginas = readdirSync(raiz, { recursive: true }).map(String).filter((f) => f.endsWith(".html"));
const erros = new Set();
let total = 0;

for (const pagina of paginas) {
  const html = readFileSync(join(raiz, pagina), "utf8");
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    total++;
    if (base && !url.startsWith(`${base}/`) && url !== base) {
      erros.add(`${pagina}: ${url} sem o prefixo ${base}`);
      continue;
    }
    const [semAncora, ancora] = url.slice(base.length).split("#");
    const caminho = decodeURIComponent(semAncora.split("?")[0]) || "/";
    let arquivo = join(raiz, caminho);
    if (existsSync(arquivo) && statSync(arquivo).isDirectory()) arquivo = join(arquivo, "index.html");
    if (!existsSync(arquivo)) erros.add(`${pagina}: ${url} não existe`);
    else if (ancora && !readFileSync(arquivo, "utf8").includes(`id="${ancora}"`)) erros.add(`${pagina}: âncora ${url} não existe`);
  }
}

console.log(`${paginas.length} páginas, ${total} links e arquivos conferidos, ${erros.size} erros`);
for (const erro of erros) console.error(erro);
if (erros.size || !total) process.exit(1);

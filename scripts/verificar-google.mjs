// Confere no site gerado o que o Google lê: título, descrição, endereço oficial, cartão e mapa do site.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const site = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const erros = [];
const ler = (f) => readFileSync(join("out", f), "utf8");
const noMapa = [...ler("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, u]) => u);
const vistos = { titulo: new Map(), descricao: new Map() };

for (const url of noMapa) {
  const caminho = url.slice(site.length);
  const falha = (texto) => erros.push(`${caminho}: ${texto}`);
  if (!url.startsWith(`${site}/`) || !existsSync(join("out", caminho, "index.html"))) { falha("está no mapa e não existe"); continue; }
  const html = ler(join(caminho, "index.html"));
  const achar = (re) => html.match(re)?.[1] ?? "";
  const dados = { titulo: achar(/<title>([^<]+)/), descricao: achar(/<meta name="description" content="([^"]+)/) };
  for (const [nome, valor] of Object.entries(dados)) {
    if (!valor) falha(`sem ${nome}`);
    else if (vistos[nome].has(valor)) falha(`${nome} igual ao de ${vistos[nome].get(valor)}`);
    else vistos[nome].set(valor, caminho);
  }
  if (achar(/<link rel="canonical" href="([^"]+)/) !== url && !(caminho === "/" && achar(/<link rel="canonical" href="([^"]+)/) === site)) falha(`endereço oficial errado: ${achar(/<link rel="canonical" href="([^"]+)/)}`);
  const cartao = achar(/<meta property="og:image" content="([^"]+)/);
  if (!cartao) falha("sem imagem de compartilhamento");
  else if (cartao.startsWith(site) && !existsSync(join("out", decodeURIComponent(cartao.slice(site.length))))) falha(`imagem não existe: ${cartao}`);
  if ((html.match(/<h1[ >]/g) ?? []).length !== 1) falha("precisa de um título principal");
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json);
  const fora = /<meta name="robots" content="noindex/.test(html);
  if (fora !== (process.env.SITE_NO_AR !== "1")) falha(fora ? "está fora do Google" : "aparece no Google antes da hora");
}

// Contas, painel, rascunhos e exemplos ficam sempre fora.
for (const f of readdirSync("out", { recursive: true }).map((x) => String(x).replaceAll("\\", "/"))) {
  if (/^(admin|conta)\/.*html$|\/ver\/index\.html$|anuncio-de-exemplo\/index\.html$/.test(f) && !/name="robots" content="noindex/.test(ler(f))) erros.push(`${f}: precisa ficar fora do Google`);
}

console.log(`${noMapa.length} páginas no mapa do site, ${erros.length} erros`);
for (const erro of erros) console.error(erro);
if (erros.length || noMapa.length < 30) process.exit(1);

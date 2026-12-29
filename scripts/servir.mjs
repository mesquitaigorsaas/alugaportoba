// Serve a pasta out/ como a hospedagem faz: endereço que não existe recebe a página 404.html.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".json": "application/json" };

createServer((pedido, resposta) => {
  const caminho = normalize(decodeURIComponent(new URL(pedido.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  let arquivo = join("out", caminho);
  if (existsSync(arquivo) && statSync(arquivo).isDirectory()) arquivo = join(arquivo, "index.html");
  const achou = existsSync(arquivo);
  if (!achou) arquivo = "out/404.html";
  resposta.writeHead(achou ? 200 : 404, { "Content-Type": tipos[extname(arquivo)] ?? "application/octet-stream" }).end(readFileSync(arquivo));
}).listen(3000);

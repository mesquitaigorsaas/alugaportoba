import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const { API_URL = "", SERVICE_ROLE_KEY = "" } = process.env;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API_URL)) throw new Error("os testes só rodam em banco local");
const servico = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const senha = randomUUID();
const s = randomUUID().slice(0, 8);

const publicas = [...readFileSync("out/sitemap.xml", "utf8").matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map(([, c]) => c || "/")
  .concat("/termos/", "/privacidade/", "/creditos/", "/conta/entrar/", "/conta/cadastro/", "/conta/recuperar/", "/hospedagens/trancoso/anuncio-de-exemplo/", "/nao-existe/");
const daEquipe = ["/conta/", "/conta/plano/", "/conta/anuncio/", "/admin/", "/admin/anuncios/", "/admin/anunciantes/", "/admin/assinaturas/", "/admin/guia/", "/admin/avaliacoes/", "/admin/destinos/", "/admin/planos/", "/admin/equipe/"];

function vigiar(page: Page) {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(`${page.url()}: ${e.message}`));
  page.on("console", (m) => { if (/Content Security Policy|Content-Security-Policy|hydrat/i.test(m.text())) erros.push(`${page.url()}: ${m.text()}`); });
  return erros;
}

async function conferir(page: Page, caminho: string, navegador: string, largura: number) {
  await page.goto(caminho);
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByText(/^(Abrindo|Carregando a busca|Buscando hospedagens)/)).toHaveCount(0);
  const problemas = await page.evaluate(async (l) => {
    const ruins: string[] = [];
    if (document.documentElement.scrollWidth > l) ruins.push(`rolagem lateral: ${document.documentElement.scrollWidth}`);
    if (document.querySelectorAll("h1").length !== 1) ruins.push("títulos principais: " + document.querySelectorAll("h1").length);
    for (const i of document.images) i.loading = "eager";
    await Promise.all([...document.images].map((i) => i.decode().catch(() => ruins.push(`imagem: ${i.currentSrc || i.src}`))));
    return ruins;
  }, largura);
  if (navegador === "chromium") {
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    problemas.push(...violations.map((v) => `acessibilidade ${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`));
  }
  return problemas.map((p) => `${caminho} em ${largura}: ${p}`);
}

async function criar(nome: string, papel?: string) {
  const email = `${nome}-${s}@exemplo.test`;
  const { data, error } = await servico.auth.admin.createUser({
    email, password: senha, email_confirm: true,
    user_metadata: { name: `Pessoa ${nome}`, business_name: `Negócio ${nome} ${s}`, whatsapp: "5573999990000", terms_version: "teste" },
  });
  if (error) throw error;
  if (papel) await servico.from("profiles").update({ role: papel }).eq("id", data.user.id).throwOnError();
  const { data: a } = await servico.from("advertisers").select("id").eq("user_id", data.user.id).single().throwOnError();
  return { email, anunciante: a!.id as string };
}

for (const largura of [360, 768, 1280]) {
  test(`todas as páginas abrem inteiras em ${largura}`, async ({ page, browserName }) => {
    test.setTimeout(400_000);
    const erros = vigiar(page);
    await page.setViewportSize({ width: largura, height: 800 });
    const problemas: string[] = [];
    for (const caminho of publicas) problemas.push(...await conferir(page, caminho, browserName, largura));
    expect([...problemas, ...erros]).toEqual([]);
  });
}

test("conta e painel abrem inteiros e acessíveis", async ({ page, browserName }) => {
  test.setTimeout(300_000);
  const erros = vigiar(page);
  const { email } = await criar("chefe", "admin");
  await page.goto("/conta/entrar/");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Seus dados" })).toBeVisible();
  const problemas: string[] = [];
  for (const largura of [360, 1280]) {
    await page.setViewportSize({ width: largura, height: 800 });
    for (const caminho of daEquipe) problemas.push(...await conferir(page, caminho, browserName, largura));
  }
  expect([...problemas, ...erros]).toEqual([]);
});

test("busca: cada filtro e ordem traz exatamente o esperado, e texto com código não roda", async ({ page }) => {
  test.setTimeout(200_000);
  const erros = vigiar(page);
  const { anunciante } = await criar("dona");
  const lista = async (t: string) => (await servico.from(t).select("id, slug").throwOnError()).data as { id: string; slug: string }[];
  const [destinos, tipos, itens] = await Promise.all(["destinations", "accommodation_categories", "amenities"].map(lista));
  const { data: plano } = await servico.from("plans").select("id").eq("name", "Destaque").single().throwOnError();
  await servico.from("subscriptions").insert({ advertiser_id: anunciante, plan_id: plano!.id, listing_limit: 50, start_date: "2026-01-01", expiration_date: "2099-01-01", payment_status: "paid" }).throwOnError();

  // 32 anúncios com combinações variadas; a cada 7, um sem preço.
  const codigo = `<img src=x onerror="window.invadiu=1"> <script>window.invadiu=1</script>`;
  const todos = Array.from({ length: 32 }, (_, i) => ({
    titulo: i === 0 ? `${codigo} ${s}` : `Hospedagem ${String(i).padStart(2, "0")} ${s}`,
    destino: destinos[i % 4], tipo: tipos[i % 6], preco: i % 7 === 6 ? null : 100 + i * 37,
    itens: itens.filter((_, j) => (i + j) % 3 === 0),
  }));
  // Quem publica é a administração, com a própria conta, como no site.
  const equipe = createClient(API_URL, process.env.ANON_KEY!, { auth: { persistSession: false } });
  await equipe.auth.signInWithPassword({ email: (await criar("publica", "admin")).email, password: senha });
  const { data: salvos } = await equipe.from("accommodations").insert(todos.map((a, i) => ({
    advertiser_id: anunciante, destination_id: a.destino.id, category_id: a.tipo.id, title: a.titulo, slug: `geral-${s}-${i}`, description: i === 0 ? `${codigo}\n\nTítulo ${codigo}\nTexto` : "Texto de teste.", address: i === 0 ? codigo : "Centro",
    nightly_price: a.preco, price_type: a.preco ? "nightly" : "on_request", status: "published",
  }))).select("id, slug").throwOnError();
  await servico.from("accommodation_amenities").insert(todos.flatMap((a, i) => a.itens.map((x) => ({ accommodation_id: salvos!.find((v) => v.slug === `geral-${s}-${i}`)!.id, amenity_id: x.id })))).throwOnError();

  type A = (typeof todos)[number];
  const tem = (a: A, ...n: string[]) => n.every((x) => a.itens.some((i) => i.slug === x));
  const casos: [string, (a: A) => boolean][] = [
    ["", () => true],
    ...destinos.map((d): [string, (a: A) => boolean] => [`destino=${d.slug}`, (a) => a.destino.slug === d.slug]),
    ...tipos.map((t): [string, (a: A) => boolean] => [`tipo=${t.slug}`, (a) => a.tipo.slug === t.slug]),
    ...itens.map((i): [string, (a: A) => boolean] => [`itens=${i.slug}`, (a) => tem(a, i.slug)]),
    ["min=300&max=800&ordem=menor", (a) => a.preco !== null && a.preco >= 300 && a.preco <= 800],
    ["ordem=maior", () => true],
    ["destino=trancoso&max=700&itens=piscina&ordem=maior", (a) => a.destino.slug === "trancoso" && a.preco !== null && a.preco <= 700 && tem(a, "piscina")],
  ];
  for (const [filtro, vale] of casos) {
    await page.goto(`/hospedagens/?${filtro}`);
    const esperados = todos.filter(vale);
    if (!esperados.length) { await expect(page.getByText("Nenhum resultado"), filtro).toBeVisible(); continue; }
    await expect(page.getByRole("heading", { name: /hospedagens? encontradas?$/ }), filtro).toHaveText(new RegExp(`^${esperados.length} `));
    const cartoes = page.locator("main li h3");
    for (let vistos = 12; vistos < esperados.length; vistos += 12) {
      await expect(cartoes).toHaveCount(vistos);
      await page.getByRole("button", { name: "Mostrar mais" }).click();
    }
    await expect(cartoes, filtro).toHaveCount(esperados.length);
    const titulos = await cartoes.allTextContents();
    expect([...titulos].sort(), filtro).toEqual(esperados.map((a) => a.titulo).sort());
    if (filtro.includes("ordem=")) {
      const precos = titulos.map((t) => todos.find((a) => a.titulo === t)!.preco).filter((p) => p !== null);
      expect(precos, filtro).toEqual([...precos].sort((a, b) => filtro.includes("menor") ? a - b : b - a));
      const semPreco = titulos.findIndex((t) => todos.find((a) => a.titulo === t)!.preco === null);
      if (semPreco >= 0) expect(semPreco, "sem preço por último").toBe(precos.length);
    }
  }

  await page.goto(`/hospedagens/ver/?h=${todos[0].destino.slug}/geral-${s}-0`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("<img src=x");
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => "invadiu" in window)).toBe(false);
  await servico.from("accommodations").delete().in("id", salvos!.map((a) => a.id)).throwOnError();
  expect(erros).toEqual([]);
});

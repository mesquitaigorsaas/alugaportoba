import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

const { API_URL = "", SERVICE_ROLE_KEY = "" } = process.env;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API_URL)) throw new Error("os testes só rodam em banco local");
const servico = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

test("guia: editor cria, publica e põe foto; visitante encontra", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const erros: string[] = [];
  const visitante = await (await browser.newContext()).newPage();
  for (const p of [page, visitante]) {
    p.on("pageerror", (e) => erros.push(e.message));
    p.on("console", (m) => { if (m.text().includes("Content Security Policy")) erros.push(m.text()); });
  }

  const sufixo = randomUUID().slice(0, 8);
  const nome = `Praia Exemplo ${sufixo}`;
  const email = `editor-${sufixo}@exemplo.test`;
  const senha = randomUUID();
  const { data, error } = await servico.auth.admin.createUser({
    email, password: senha, email_confirm: true,
    user_metadata: { name: "Editor", business_name: "Guia", whatsapp: "5573999990000", terms_version: "teste" },
  });
  if (error) throw error;
  await servico.from("profiles").update({ role: "editor" }).eq("id", data.user.id).throwOnError();

  await page.goto("/conta/entrar/");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("link", { name: /Abrir a administração/ }).click();
  await page.getByRole("link", { name: "Guia turístico", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Praia do Espelho" })).toBeVisible();
  await page.getByRole("link", { name: "Adicionar praia" }).click();
  await page.getByLabel("Nome").fill(nome);
  await page.getByRole("combobox", { name: "Destino" }).selectOption({ label: "Trancoso" });
  await page.getByLabel("Descrição").fill("Texto de exemplo usado só nos testes automáticos.");
  await page.getByRole("combobox", { name: "Situação" }).selectOption("published");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Para publicar, confira")).toBeVisible();
  await page.getByLabel("Conferi as informações hoje").check();
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("heading", { name: nome })).toBeVisible();
  await page.getByLabel("Foto", { exact: true }).setInputFiles("public/fotos/trancoso.webp");
  await page.getByLabel("O que a foto mostra").fill("Foto de exemplo");
  await page.getByLabel("Autor da foto").fill("Autor de exemplo");
  await page.getByRole("button", { name: "Adicionar foto" }).click();
  await expect(page.getByText("Foto adicionada.")).toBeVisible();
  await page.screenshot({ path: "telas/guia-editar.png", fullPage: true });

  await visitante.goto("/praias/?destino=trancoso");
  await expect(visitante.getByRole("heading", { name: "Caraíva" })).toHaveCount(0);
  await visitante.getByRole("link", { name: nome }).click();
  await expect(visitante.getByRole("heading", { name: nome })).toBeVisible();
  await expect(visitante.getByText("Foto: Autor de exemplo")).toBeVisible();
  await expect(visitante.getByRole("link", { name: "Ver hospedagens" })).toHaveAttribute("href", /destino=trancoso/);

  await expect(visitante.getByText("Ainda não há avaliações")).toBeVisible();
  await visitante.getByText(`Avaliar ${nome}`).click();
  await visitante.getByText("4", { exact: true }).click();
  await visitante.getByLabel("Como foi?").fill("Comentário de exemplo do teste.");
  await visitante.getByLabel("Seu nome").fill("Visitante exemplo");
  await visitante.screenshot({ path: "telas/avaliar.png", fullPage: true });
  await visitante.getByRole("button", { name: "Enviar avaliação" }).click();
  await expect(visitante.getByText("Avaliação enviada.")).toBeVisible();
  await visitante.reload();
  await expect(visitante.getByText("Ainda não há avaliações")).toBeVisible();

  const edicao = page.url();
  await page.goto("/conta/");
  await page.getByRole("link", { name: "Abrir a administração (1)" }).click();
  await page.getByRole("link", { name: "1 avaliação para conferir" }).click();
  const pendente = page.getByRole("listitem").filter({ hasText: nome });
  await expect(pendente).toContainText("Comentário de exemplo do teste.");
  await page.screenshot({ path: "telas/avaliacoes-equipe.png", fullPage: true });
  await pendente.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Avaliação publicada.")).toBeVisible();
  await visitante.reload();
  await expect(visitante.getByText("Nota média 4 de 5")).toBeVisible();
  await expect(visitante.getByText("Comentário de exemplo do teste.")).toBeVisible();
  await page.goto(edicao);

  await page.getByRole("combobox", { name: "Situação" }).selectOption("draft");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Salvo como rascunho")).toBeVisible();
  await visitante.reload();
  await expect(visitante.getByText("Página não encontrada no guia")).toBeVisible();

  const paginas: [string, string][] = [
    ["/praias/", "Praia do Mutá"], ["/o-que-fazer/?destino=trancoso", "Rio Trancoso"], ["/caraiva/", "Praia do Satu"],
    ["/praias/ver/?p=trancoso/espelho", "Onde ficar em Trancoso"], ["/praias/trancoso/espelho/", "Onde ficar em Trancoso"], ["/o-que-fazer/ver/?p=arraial-dajuda/eco-parque", "Para visitar"],
  ];
  await visitante.setViewportSize({ width: 360, height: 800 });
  for (const [endereco, marca] of paginas) {
    await visitante.goto(endereco);
    await expect(visitante.getByRole("heading", { name: marca })).toBeVisible();
    expect(await visitante.evaluate(() => document.documentElement.scrollWidth), endereco).toBeLessThanOrEqual(360);
  }
  await visitante.goto("/praias/ver/?p=arraial-dajuda/mucuge");
  await expect(visitante.getByRole("link", { name: "CC BY 3.0" })).toBeVisible();
  // Sem o banco, a página pronta continua inteira. Endereço sem a ficha leva ao guia do destino.
  await visitante.route("**/rest/v1/**", (r) => r.abort());
  await visitante.goto("/praias/trancoso/espelho/");
  await expect(visitante.getByRole("heading", { name: "Como chegar" })).toBeVisible();
  await visitante.unroute("**/rest/v1/**");
  await visitante.goto("/praias/caraiva/");
  await expect(visitante).toHaveURL(/\/praias\/\?destino=caraiva/);
  await visitante.goto("/creditos/");
  const imagens = visitante.locator("main img");
  await expect(imagens).toHaveCount(55);
  for (const img of await imagens.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  }
  expect(erros).toEqual([]);
});

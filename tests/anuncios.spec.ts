import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const { API_URL = "", SERVICE_ROLE_KEY = "" } = process.env;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API_URL)) throw new Error("os testes só rodam em banco local");
const servico = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const senha = randomUUID();
const sufixo = randomUUID().slice(0, 8);
const nome = `Pousada Exemplo ${sufixo}`;

async function criar(papel: string) {
  const email = `${papel}-${sufixo}@exemplo.test`;
  const { data, error } = await servico.auth.admin.createUser({
    email, password: senha, email_confirm: true,
    user_metadata: { name: papel, business_name: `Negócio ${papel}`, whatsapp: "5573999990000", terms_version: "teste" },
  });
  if (error) throw error;
  if (papel !== "advertiser") await servico.from("profiles").update({ role: papel }).eq("id", data.user.id).throwOnError();
  return email;
}

async function entrar(page: Page, email: string) {
  await page.goto("/conta/entrar/");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Seus dados" })).toBeVisible();
}

test("anúncio: cadastro, fotos, aprovação, busca, contato e denúncia", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const erros: string[] = [];
  const nova = async () => {
    const p = await (await browser.newContext()).newPage();
    p.on("pageerror", (e) => erros.push(e.message));
    return p;
  };
  page.on("pageerror", (e) => erros.push(e.message));
  const equipe = await nova();
  const visitante = await nova();

  await entrar(page, await criar("advertiser"));
  await page.goto("/admin/");
  await expect(page.getByText("Esta página é só para a equipe")).toBeVisible();
  await page.goto("/conta/");
  await page.getByRole("link", { name: "Criar anúncio" }).click();
  await page.getByLabel("Nome da hospedagem").fill(nome);
  await page.getByLabel("Destino", { exact: true }).selectOption({ label: "Trancoso" });
  await expect(page.getByLabel("Destino", { exact: true }).locator("option")).toHaveCount(5);
  await page.getByLabel("Tipo de hospedagem").selectOption({ label: "Pousada" });
  await page.getByLabel("Descrição").fill("Texto de exemplo usado só nos testes automáticos do site.");
  await page.getByLabel("Endereço ou localização").fill("Centro");
  await page.getByLabel("Hóspedes").fill("4");
  await page.getByLabel("Diária em reais").fill("abc");
  await page.getByLabel("Piscina").check();
  await page.getByLabel("Rampa de acesso").check();
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Confira o preço da diária").first()).toBeVisible();
  await page.getByLabel("Diária em reais").fill("1.250,50");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Rascunho salvo").first()).toBeVisible();
  const aprovar = page.getByRole("button", { name: "Enviar para aprovação" });
  await expect(aprovar).toBeDisabled();
  await page.getByLabel("Adicionar fotos").setInputFiles(["public/fotos/trancoso.webp", "public/fotos/caraiva.webp"]);
  await expect(page.getByRole("button", { name: "Apagar" })).toHaveCount(2);
  await page.getByRole("button", { name: "Usar como capa" }).click();
  await expect(aprovar).toBeEnabled();
  await page.screenshot({ path: "telas/anuncio-editar.png", fullPage: true });
  await aprovar.click();
  await expect(page.getByText("Anúncio enviado para aprovação.").first()).toBeVisible();

  // Sem plano o anúncio não entra no ar: a anunciante usa o período grátis.
  await page.goto("/conta/");
  await page.getByRole("link", { name: "Escolher meu plano" }).click();
  await page.getByRole("button", { name: "Quero meus dias grátis" }).click();
  await expect(page.getByText("Período grátis ativado.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Plano Essencial" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar para o Pix" }).click();
  await expect(page.getByRole("heading", { name: "Falta só o Pix" })).toBeVisible();
  await page.screenshot({ path: "telas/plano.png", fullPage: true });

  const busca = "/hospedagens/?destino=trancoso&tipo=pousada&min=1000&max=1300&itens=piscina,rampa-de-acesso&ordem=menor";
  await visitante.goto(busca);
  await expect(visitante.getByText("Nenhum resultado")).toBeVisible();

  // A equipe devolve com recado; a anunciante corrige e envia de novo.
  await entrar(equipe, await criar("operator"));
  await equipe.getByRole("link", { name: /Abrir a administração/ }).click();
  await expect(equipe.getByRole("link", { name: /para aprovar/ })).toBeVisible();
  await equipe.screenshot({ path: "telas/admin-resumo.png", fullPage: true });
  await equipe.getByRole("navigation", { name: "Administração" }).getByRole("link", { name: "Anúncios", exact: true }).click();
  const linha = equipe.getByRole("listitem").filter({ hasText: nome });
  await linha.getByText("Devolver ou suspender").click();
  await linha.getByLabel("Recado para o anunciante").fill("Conte mais sobre os quartos.");
  await linha.getByRole("button", { name: "Devolver para correção" }).click();
  await expect(equipe.getByText("devolvido ao anunciante")).toBeVisible();
  // A equipe também só escolhe entre as opções em uso: 4 destinos e 6 tipos, mais "Escolha".
  const formulario = await equipe.context().newPage();
  await formulario.goto("/conta/anuncio/");
  await expect(formulario.getByLabel("Destino", { exact: true }).locator("option")).toHaveCount(5);
  await expect(formulario.getByLabel("Tipo de hospedagem").locator("option")).toHaveCount(7);
  await formulario.close();
  await page.goto("/conta/");
  await expect(page.getByText("Conte mais sobre os quartos.")).toBeVisible();
  await page.getByRole("link", { name: `Editar ${nome}` }).click();
  await page.getByLabel("Quartos").fill("2");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Alterações salvas.").first()).toBeVisible();
  await aprovar.click();
  await expect(page.getByText("Anúncio enviado para aprovação.").first()).toBeVisible();
  await equipe.reload();
  await equipe.screenshot({ path: "telas/admin.png", fullPage: true });
  await linha.getByRole("button", { name: "Aprovar e publicar" }).click();
  await expect(equipe.getByText("publicado.")).toBeVisible();

  await visitante.goto(busca);
  await expect(visitante.getByText("1 hospedagem encontrada")).toBeVisible();
  await visitante.screenshot({ path: "telas/hospedagens.png", fullPage: true });
  await visitante.goto("/hospedagens/?destino=trancoso&itens=piscina,elevador");
  await expect(visitante.getByText("Nenhum resultado")).toBeVisible();
  await visitante.goto(busca);
  await visitante.getByRole("link", { name: nome }).click();
  await expect(visitante.getByRole("heading", { level: 1, name: nome })).toBeVisible();
  await expect(visitante.getByText("R$ 1.250,50 por diária")).toBeVisible();
  await expect(visitante.getByRole("link", { name: "Consultar disponibilidade" })).toHaveAttribute("href", /wa\.me\/5573999990000\?text=.*Encontrei/);
  await visitante.getByRole("button", { name: /Ampliar/ }).first().click();
  await visitante.getByRole("button", { name: "Próxima" }).click();
  await expect(visitante.getByText("2 de 2", { exact: true })).toBeVisible();
  await visitante.getByRole("button", { name: "Fechar" }).click();
  await visitante.getByText("Denunciar este anúncio").click();
  await visitante.getByLabel("O que aconteceu?").fill("Denúncia de exemplo do teste.");
  await visitante.getByRole("button", { name: "Enviar denúncia" }).click();
  await expect(visitante.getByText("Denúncia enviada.")).toBeVisible();
  const endereco = visitante.url();

  await equipe.reload();
  await equipe.getByRole("listitem").filter({ hasText: "Denúncia de exemplo do teste." }).getByRole("button", { name: "Encerrar denúncia" }).click();
  await expect(equipe.getByText("Denúncia encerrada.")).toBeVisible();

  for (const [p, onde, texto] of [
    [visitante, endereco, nome], [visitante, busca, nome], [page, page.url(), "Seu anúncio está no ar."],
    [page, "/conta/", nome], [page, "/conta/plano/", "Plano Essencial"], [equipe, "/admin/anuncios/", "Nenhuma denúncia em aberto."],
  ] as const) {
    await p.setViewportSize({ width: 360, height: 740 });
    await p.goto(onde);
    await expect(p.getByText(texto).first()).toBeAttached();
    expect(await p.evaluate(() => document.documentElement.scrollWidth), onde).toBeLessThanOrEqual(360);
  }
  await visitante.goto(endereco);
  await expect(visitante.getByRole("heading", { level: 1, name: nome })).toBeVisible();
  await visitante.screenshot({ path: "telas/hospedagem-celular.png", fullPage: true });

  // Mudar o título tira o anúncio do ar até nova aprovação.
  await page.goto("/conta/");
  await page.getByRole("link", { name: `Editar ${nome}` }).click();
  await page.getByLabel("Nome da hospedagem").fill(`${nome} nova`);
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Aguardando aprovação")).toBeVisible();
  await visitante.reload();
  await expect(visitante.getByText("Hospedagem não encontrada")).toBeVisible();
  expect(erros).toEqual([]);
});

test("anúncio de exemplo: aparece nos 4 destinos, avisa que não existe e não abre conversa", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const destino of ["porto-seguro", "arraial-dajuda", "trancoso", "caraiva"]) {
    await page.goto(`/hospedagens/?destino=${destino}&itens=elevador,vaga-especial`);
    await expect(page.getByText("Anúncio de exemplo", { exact: true })).toHaveCount(1);
    await page.getByRole("link", { name: "Pousada Exemplo" }).click();
    await expect(page.getByText("Esta hospedagem não existe e não aceita reservas.")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Ampliar/ })).toHaveCount(8);
    await expect(page.getByRole("link", { name: "Procurar no mapa" })).toHaveAttribute("href", /maps\/search.*Porto%20Seguro/);
    await expect(page.getByRole("link", { name: "Consultar disponibilidade" })).toHaveCount(0);
    await page.getByRole("button", { name: "Consultar disponibilidade" }).click();
    await expect(page.getByText("Este é um exemplo. Em um anúncio real")).toBeVisible();
    await expect(page.getByText("Denunciar este anúncio")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  await page.getByRole("link", { name: "Anunciar minha hospedagem" }).click();
  await expect(page.getByRole("link", { name: "Ver um anúncio de exemplo" })).toBeVisible();
});

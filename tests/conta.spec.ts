import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const caixa = "http://127.0.0.1:54324/api/v1";
const email = `teste-${randomUUID().slice(0, 8)}@exemplo.test`;
const senha = randomUUID();
const novaSenha = randomUUID();

async function linkDoEmail(quantos: number) {
  let link = "";
  await expect.poll(async () => {
    const busca = await (await fetch(`${caixa}/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    if (busca.messages.length < quantos) return false;
    const mensagem = await (await fetch(`${caixa}/message/${busca.messages[0].ID}`)).json();
    link = /href="([^"]*\/verify[^"]*)"/.exec(mensagem.HTML)?.[1].replaceAll("&amp;", "&") ?? "";
    return link !== "";
  }, { timeout: 15_000 }).toBe(true);
  return link;
}

async function entrar(page: Page, s: string) {
  await page.goto("/conta/entrar/");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(s);
  await page.getByRole("button", { name: "Entrar" }).click();
}

const painel = (page: Page) => page.getByRole("heading", { name: "Seus dados" });

test("cadastro, confirmação, login, edição e recuperação de senha", async ({ page, browser }) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));

  await page.goto("/conta/");
  await expect(page).toHaveURL(/\/conta\/entrar/);
  await page.getByRole("link", { name: "Criar conta de anunciante" }).click();
  await page.getByLabel("Seu nome").fill("Pessoa de Teste");
  await page.getByLabel("Nome comercial").fill("Pousada de Teste");
  await page.getByLabel("WhatsApp com DDD").fill("123");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Crie uma senha").fill(senha);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Confira o WhatsApp e o telefone")).toBeVisible();
  await page.getByLabel("WhatsApp com DDD").fill("(73) 99999-0000");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("heading", { name: "Confira seu e-mail" })).toBeVisible();

  await entrar(page, senha);
  await expect(page.getByText("Falta confirmar seu e-mail")).toBeVisible();

  // O link é aberto em outro navegador, como acontece no celular.
  const outro = await (await browser.newContext()).newPage();
  const confirmacao = await linkDoEmail(1);
  await outro.goto(confirmacao);
  await expect(painel(outro)).toBeVisible();
  await expect(outro.getByLabel("WhatsApp com DDD")).toHaveValue("(73) 99999-0000");

  const usado = await (await browser.newContext()).newPage();
  await usado.goto(confirmacao);
  await expect(usado.getByText("Este link venceu ou já foi usado")).toBeVisible();

  await entrar(page, "senha-errada");
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  await entrar(page, senha);
  await expect(painel(page)).toBeVisible();
  await page.getByLabel("Nome comercial").fill("Pousada Renomeada");
  await page.getByRole("button", { name: "Salvar dados" }).click();
  await expect(page.getByText("Dados salvos.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Nome comercial")).toHaveValue("Pousada Renomeada");
  // Logado, o menu mostra Sair no lugar de Entrar; sair volta ao início.
  const topo = page.getByRole("banner");
  await expect(topo.getByRole("link", { name: "Entrar" })).toHaveCount(0);
  await expect(topo.getByRole("link", { name: "Minha conta" })).toBeVisible();
  await topo.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByRole("heading", { name: "Encontre sua hospedagem perfeita!" })).toBeVisible();
  await expect(topo.getByRole("link", { name: "Entrar" })).toBeVisible();
  await page.goto("/conta/");
  await expect(page).toHaveURL(/\/conta\/entrar/);

  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await page.getByLabel("E-mail da sua conta").fill(email);
  await page.getByRole("button", { name: "Receber link" }).click();
  await expect(page.getByText("Se este e-mail tiver cadastro")).toBeVisible();
  await page.goto(await linkDoEmail(2));
  await page.getByLabel("Nova senha", { exact: true }).fill(novaSenha);
  await page.getByLabel("Repita a nova senha").fill("outra-coisa");
  await page.getByRole("button", { name: "Salvar senha" }).click();
  await expect(page.getByText("As duas senhas estão diferentes.")).toBeVisible();
  await page.getByLabel("Repita a nova senha").fill(novaSenha);
  await page.getByRole("button", { name: "Salvar senha" }).click();
  await expect(page.getByText("Sua senha foi alterada.")).toBeVisible();
  await page.getByRole("link", { name: "Ir para minha conta" }).click();
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page.getByRole("heading", { name: "Encontre sua hospedagem perfeita!" })).toBeVisible();

  await entrar(page, senha);
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  await entrar(page, novaSenha);
  await expect(painel(page)).toBeVisible();
  expect(erros).toEqual([]);
});

test("nova senha sem link válido e páginas sem rolagem lateral", async ({ page }) => {
  await page.goto("/conta/nova-senha/");
  await expect(page.getByText("Este link venceu ou já foi usado.")).toBeVisible();
  await page.setViewportSize({ width: 360, height: 740 });
  for (const p of ["conta/entrar", "conta/cadastro", "conta/recuperar", "conta/nova-senha", "termos", "privacidade"]) {
    await page.goto(`/${p}/`);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), p).toBeLessThanOrEqual(360);
    await page.screenshot({ path: `telas/${p.replace("/", "-")}.png`, fullPage: true });
  }
});

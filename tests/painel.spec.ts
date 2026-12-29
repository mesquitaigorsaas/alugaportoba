import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

const { API_URL = "", SERVICE_ROLE_KEY = "" } = process.env;
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API_URL)) throw new Error("os testes só rodam em banco local");
const servico = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const senha = randomUUID();
const sufixo = randomUUID().slice(0, 8);

async function criar(nome: string, papel?: string) {
  const email = `${nome}-${sufixo}@exemplo.test`;
  const { data, error } = await servico.auth.admin.createUser({
    email, password: senha, email_confirm: true,
    user_metadata: { name: `${nome} ${sufixo}`, business_name: `Negócio ${nome}`, whatsapp: "5573999990000", terms_version: "teste" },
  });
  if (error) throw error;
  if (papel) await servico.from("profiles").update({ role: papel }).eq("id", data.user.id).throwOnError();
  return email;
}

test("painel: anunciante sem conta, destaque, exclusão, destinos, planos e equipe", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const erros: string[] = [];
  const visitante = await (await browser.newContext()).newPage();
  for (const p of [page, visitante]) p.on("pageerror", (e) => erros.push(e.message));
  page.on("dialog", (d) => d.accept());
  const menu = (nome: string) => page.getByRole("navigation", { name: "Administração" }).getByRole("link", { name: nome, exact: true }).click();
  const semRolagem = async (nome: string) => {
    await page.setViewportSize({ width: 360, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), nome).toBeLessThanOrEqual(360);
    await page.screenshot({ path: `telas/admin-${nome}.png`, fullPage: true });
    await page.setViewportSize({ width: 1280, height: 800 });
  };

  const chefe = await criar("chefe", "admin");
  const colega = await criar("colega");
  await page.goto("/conta/entrar/");
  await page.getByLabel("E-mail").fill(chefe);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("link", { name: /Abrir a administração/ }).click();
  await expect(page.getByRole("heading", { name: "Números" })).toBeVisible();
  await semRolagem("resumo-celular");

  // A cópia de segurança abre como ZIP e traz os dados.
  const [baixado] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar cópia" }).click()]);
  await expect(page.getByText("Cópia pronta:")).toBeVisible();
  const copia = await baixado.path();
  execFileSync("unzip", ["-tq", copia]);
  expect(JSON.parse(execFileSync("unzip", ["-p", copia, "dados/beaches.json"], { encoding: "utf8" })).length).toBeGreaterThan(10);

  // Anunciante cadastrado pela equipe, com anúncio criado em nome dele.
  const negocio = `Pousada da equipe ${sufixo}`;
  const titulo = `Hospedagem ${sufixo}`;
  await menu("Anunciantes");
  await page.getByRole("link", { name: "Cadastrar anunciante" }).click();
  // A lista também tem um campo "Nome comercial": o WhatsApp só existe no formulário.
  await page.getByLabel("WhatsApp com DDD").fill("(73) 99999-0000");
  await page.getByLabel("Nome comercial").fill(negocio);
  await page.getByLabel(/O anunciante autorizou/).check();
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.getByRole("heading", { name: negocio })).toBeVisible();
  const anunciante = page.url();
  await page.getByRole("link", { name: "Criar anúncio para este anunciante" }).click();
  await page.getByLabel("Nome da hospedagem").fill(titulo);
  await page.getByLabel("Destino", { exact: true }).selectOption({ label: "Caraíva" });
  await page.getByLabel("Tipo de hospedagem").selectOption({ label: "Casa" });
  await page.getByLabel("Descrição").fill("Texto de exemplo usado só nos testes automáticos do site.");
  await page.getByLabel("Endereço ou localização").fill("Centro");
  await page.getByLabel("Hóspedes").fill("4");
  await page.getByLabel("Diária em reais").fill("300");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Rascunho salvo").first()).toBeVisible();
  await page.getByLabel("Adicionar fotos").setInputFiles("public/fotos/caraiva.webp");
  await expect(page.getByRole("button", { name: "Apagar" })).toHaveCount(1);
  await page.getByRole("button", { name: "Enviar para aprovação" }).click();
  await expect(page.getByText("Anúncio enviado para aprovação.").first()).toBeVisible();

  await page.goto("/admin/anuncios/");
  const linha = page.getByRole("listitem").filter({ hasText: titulo });
  await expect(linha.getByRole("link", { name: negocio })).toBeVisible();
  await linha.getByRole("button", { name: "Aprovar e publicar" }).click();
  await expect(page.getByText("o anunciante não tem plano em dia")).toBeVisible();

  // Chave Pix, pedido em nome do anunciante e pagamento confirmado.
  await menu("Assinaturas");
  await page.getByLabel("Chave Pix").fill("12345678901");
  await page.getByLabel("Nome que aparece no Pix").fill("EMPRESA DE TESTE");
  await page.getByRole("button", { name: "Salvar ajustes" }).click();
  await expect(page.getByText("CPF não é aceito")).toBeVisible();
  await page.getByLabel("Chave Pix").fill("123e4567-e89b-12d3-a456-426614174000");
  await page.getByRole("button", { name: "Salvar ajustes" }).click();
  await expect(page.getByText("Ajustes salvos.")).toBeVisible();
  await page.goto(anunciante);
  await page.getByText("Trimestral", { exact: true }).click();
  await page.getByRole("radio", { name: /^Essencial/ }).check();
  await page.getByRole("button", { name: "Registrar pedido" }).click();
  await expect(page.getByRole("heading", { name: "Aguardando pagamento" })).toBeVisible();
  await expect(page.getByLabel("Código Pix")).toHaveValue(/br\.gov\.bcb\.pix.*540599\.90/);
  await menu("Assinaturas");
  await page.getByRole("listitem").filter({ hasText: negocio }).getByRole("button", { name: "Confirmar pagamento" }).click();
  await expect(page.getByText("Pagamento confirmado.")).toBeVisible();
  await semRolagem("assinaturas");
  await page.goto("/admin/anuncios/");
  await linha.getByRole("button", { name: "Aprovar e publicar" }).click();
  await expect(page.getByText("publicado.")).toBeVisible();
  await page.getByLabel("Situação").selectOption("published");
  await page.getByLabel("Nome da hospedagem").fill(sufixo);
  await page.getByRole("button", { name: "Procurar" }).click();
  await linha.getByRole("button", { name: /Destacar/ }).click();
  await expect(page.getByText("está nos destaques")).toBeVisible();
  await visitante.goto("/");
  await expect(visitante.getByRole("heading", { name: "Hospedagens em destaque" })).toBeVisible();
  await expect(visitante.getByRole("link", { name: titulo })).toBeVisible();

  // Suspender tira do ar; reativar devolve.
  await page.goto(anunciante);
  await page.getByRole("button", { name: "Suspender" }).click();
  await expect(page.getByText("Os anúncios dele não aparecem no site.")).toBeVisible();
  await visitante.goto("/hospedagens/?destino=caraiva&tipo=casa");
  await expect(visitante.getByText("Nenhum resultado")).toBeVisible();
  await page.getByRole("button", { name: "Reativar" }).click();
  await expect(page.getByText("Anunciante ativo de novo.")).toBeVisible();
  await semRolagem("anunciante");
  await visitante.reload();
  await expect(visitante.getByRole("link", { name: titulo })).toBeVisible();

  // Só arquivado pode ser excluído, e as fotos vão junto.
  await page.goto("/admin/anuncios/");
  await page.getByLabel("Situação").selectOption("published");
  await linha.getByRole("button", { name: /Arquivar/ }).click();
  await expect(page.getByText("arquivado.")).toBeVisible();
  const { data: guardado } = await servico.from("accommodations").select("id").eq("title", titulo).single();
  await page.getByLabel("Situação").selectOption("archived");
  await linha.getByRole("button", { name: /Excluir/ }).click();
  await expect(page.getByText("foi excluído.")).toBeVisible();
  expect((await servico.storage.from("anuncios").list(guardado!.id)).data).toEqual([]);

  await menu("Destinos");
  await page.getByLabel("Texto de Caraíva").fill(`Texto novo de Caraíva ${sufixo}.`);
  await page.getByRole("button", { name: "Salvar" }).nth(3).click();
  await expect(page.getByText("Texto salvo.")).toBeVisible();
  await semRolagem("destinos");
  await visitante.goto("/caraiva/");
  await expect(visitante.getByText(`Texto novo de Caraíva ${sufixo}.`)).toBeVisible();

  // O preço salvo no painel é o que aparece na página inicial.
  await visitante.goto("/");
  await expect(visitante.getByRole("heading", { name: "90 dias grátis para os 20 primeiros anunciantes" })).toBeVisible();
  await expect(visitante.getByRole("link", { name: "Garantir minha vaga" })).toHaveAttribute("href", /90%20dias/);
  await visitante.getByRole("link", { name: "Planos", exact: true }).click();
  await expect(visitante.getByRole("heading", { name: "Pague um valor fixo" })).toBeInViewport();
  await expect(visitante.locator("#planos").getByText("R$ 299,90", { exact: true })).toBeVisible();
  await visitante.getByText("Trimestral", { exact: true }).click();
  await expect(visitante.locator("#planos").getByText("R$ 179,90", { exact: true })).toBeVisible();
  await expect(visitante.getByRole("link", { name: "Quero o Destaque" })).toHaveAttribute("href", /plano%20Destaque.*trimestral/);
  await menu("Planos");
  const destaque = page.getByRole("form", { name: "Plano Destaque" });
  await destaque.getByLabel("Trimestral (R$)").fill("189,90");
  await destaque.getByRole("button", { name: "Salvar Destaque" }).click();
  await expect(page.getByText("Plano Destaque salvo.")).toBeVisible();
  await semRolagem("planos");
  await visitante.reload();
  await visitante.getByText("Trimestral", { exact: true }).click();
  await expect(visitante.locator("#planos").getByText("R$ 189,90", { exact: true })).toBeVisible();
  await visitante.setViewportSize({ width: 360, height: 740 });
  expect(await visitante.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await visitante.screenshot({ path: "telas/inicio-celular.png", fullPage: true });

  await menu("Equipe");
  await page.getByLabel("E-mail da conta").fill(colega);
  await page.getByRole("button", { name: "Procurar conta" }).click();
  await expect(page.getByText("Conta encontrada.")).toBeVisible();
  const pessoa = page.getByRole("listitem").filter({ hasText: colega });
  await pessoa.getByRole("combobox").selectOption("editor");
  await pessoa.getByRole("button", { name: "Mudar" }).click();
  await expect(pessoa.getByText("Editor de conteúdo", { exact: true }).first()).toBeVisible();
  await semRolagem("equipe");
  expect((await servico.from("profiles").select("role").eq("name", `colega ${sufixo}`).single()).data?.role).toBe("editor");
  expect(erros).toEqual([]);
});

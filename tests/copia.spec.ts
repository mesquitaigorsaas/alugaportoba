import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

const { API_URL = "", ANON_KEY = "", SERVICE_ROLE_KEY = "", DB_URL = "" } = process.env;
for (const u of [API_URL, DB_URL]) if (!/(127\.0\.0\.1|localhost):/.test(u)) throw new Error("os testes só rodam em banco local");
const novo = (chave: string) => createClient(API_URL, chave, { auth: { persistSession: false } });
const servico = novo(SERVICE_ROLE_KEY);
const senha = randomUUID();

const tabelas = ["profiles", "advertisers", "destinations", "tourism_categories", "beaches", "attractions", "beach_images", "accommodation_categories", "amenities",
  "accommodations", "accommodation_images", "accommodation_amenities", "plans", "subscriptions", "subscription_payments", "commercial_settings", "reports", "reviews", "analytics", "audit_logs"];

async function retrato() {
  const tudo: Record<string, string[]> = {};
  for (const t of tabelas) {
    const { data } = await servico.from(t).select("*").limit(1000).throwOnError();
    tudo[t] = (data as object[]).map((l) => JSON.stringify(l)).sort();
  }
  return tudo;
}

async function criar(nome: string, papel?: string) {
  const { data, error } = await servico.auth.admin.createUser({
    email: `${nome}@exemplo.test`, password: senha, email_confirm: true,
    user_metadata: { name: `Pessoa ${nome}`, business_name: `Pousada ${nome}`, whatsapp: "5573999990000", terms_version: "teste" },
  });
  if (error) throw error;
  if (papel) await servico.from("profiles").update({ role: papel }).eq("id", data.user.id).throwOnError();
  return data.user.id;
}

const id = async (tabela: string, coluna: string, valor: string) => (await servico.from(tabela).select("id").eq(coluna, valor).limit(1).single().throwOnError()).data!.id as string;

test("cópia de segurança: baixa no painel, restaura em banco vazio e volta tudo igual", async ({ page }) => {
  test.setTimeout(300_000);
  await criar("chefe", "admin");
  const ana = await criar("ana");
  const anunciante = await id("advertisers", "user_id", ana);
  // O e-mail de contato pode ser outro; o acesso depende do e-mail de login.
  await servico.from("advertisers").update({ contact_email: "outro@exemplo.test" }).eq("id", anunciante).throwOnError();
  const { data: plano } = await servico.from("subscriptions").insert({ advertiser_id: anunciante, plan_id: await id("plans", "name", "Destaque"), listing_limit: 5, start_date: "2026-01-01", expiration_date: "2099-01-01", payment_status: "paid" }).select("id").single().throwOnError();
  await servico.from("subscription_payments").insert({ subscription_id: plano!.id, amount: 179.9, due_date: "2026-01-01" }).throwOnError();
  const { data: anuncio } = await servico.from("accommodations").insert({
    advertiser_id: anunciante, destination_id: await id("destinations", "slug", "trancoso"), category_id: await id("accommodation_categories", "slug", "pousada"),
    title: "Pousada d'Água $c$ \"aspas\"", slug: "pousada-da-copia", description: "Linha 1\nLinha 2 com ação, 'aspas' e \\barra", nightly_price: 1250.5, price_type: "nightly",
  }).select("id").single().throwOnError();
  await servico.from("accommodation_amenities").insert({ accommodation_id: anuncio!.id, amenity_id: await id("amenities", "slug", "piscina") }).throwOnError();
  const praia = await id("beaches", "slug", "espelho");
  const foto = readFileSync("public/fotos/trancoso-p.webp");
  const caminhos = { anuncios: `${anuncio!.id}/${randomUUID()}.webp`, turismo: `${praia}/${randomUUID()}.webp` };
  for (const [balde, caminho] of Object.entries(caminhos)) expect((await servico.storage.from(balde).upload(caminho, foto, { contentType: "image/webp" })).error).toBeNull();
  await servico.from("accommodation_images").insert({ accommodation_id: anuncio!.id, image_url: caminhos.anuncios }).throwOnError();
  await servico.from("beach_images").insert({ beach_id: praia, image_url: caminhos.turismo, alt_text: "Praia", credit: "Teste" }).throwOnError();
  await servico.from("reports").insert({ accommodation_id: anuncio!.id, reason: "outro", description: "Denúncia de teste" }).throwOnError();
  await servico.from("reviews").insert({ beach_id: praia, rating: 5, author_name: "Visitante", comment: "Comentário de teste." }).throwOnError();
  await servico.from("analytics").insert({ accommodation_id: anuncio!.id, event_type: "view" }).throwOnError();
  const antes = await retrato();

  await page.goto("/conta/entrar/");
  await page.getByLabel("E-mail").fill("chefe@exemplo.test");
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("link", { name: /Abrir a administração/ }).click();
  const [baixado] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Baixar cópia" }).click()]);
  await expect(page.getByText(/Cópia pronta: .* e 2 fotos/)).toBeVisible();
  const pasta = mkdtempSync(join(tmpdir(), "copia-"));
  execFileSync("unzip", ["-q", await baixado.path(), "-d", pasta]);

  execFileSync("supabase", ["db", "reset"], { stdio: "inherit" });
  await expect.poll(async () => (await servico.from("profiles").select("id")).data?.length, { timeout: 60_000 }).toBe(0);
  execFileSync("node", ["scripts/restaurar.mjs", pasta, join(pasta, "restaurar.sql")], { stdio: "inherit" });
  const restaurar = () => execFileSync("psql", [DB_URL, "-q", "-v", "ON_ERROR_STOP=1", "-f", join(pasta, "restaurar.sql")], { stdio: "pipe" });
  restaurar();
  expect(await retrato()).toEqual(antes);
  // Por engano em um banco em uso, a restauração se recusa.
  expect(restaurar).toThrow(/já tem contas/);
  for (const [balde, caminho] of Object.entries(caminhos)) {
    const r = await fetch(servico.storage.from(balde).getPublicUrl(caminho).data.publicUrl);
    expect(Buffer.from(await r.arrayBuffer()).equals(foto), balde).toBe(true);
  }

  // A anunciante recupera o acesso com uma senha nova e encontra o que é dela.
  const { data: link, error } = await servico.auth.admin.generateLink({ type: "recovery", email: "ana@exemplo.test" });
  expect(error).toBeNull();
  const dela = novo(ANON_KEY);
  expect((await dela.auth.verifyOtp({ type: "recovery", token_hash: link.properties!.hashed_token })).error).toBeNull();
  expect((await dela.auth.updateUser({ password: `${senha}-nova` })).error).toBeNull();
  expect((await novo(ANON_KEY).auth.signInWithPassword({ email: "ana@exemplo.test", password: `${senha}-nova` })).error).toBeNull();
  expect((await dela.from("accommodations").select("title").eq("advertiser_id", anunciante)).data).toHaveLength(1);
});

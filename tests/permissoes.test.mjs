// Confere as permissões do banco como cada tipo de usuário as encontra.
// Roda só contra o Supabase temporário dos testes.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = process.env;
assert.match(API_URL ?? "", /^http:\/\/(127\.0\.0\.1|localhost):/, "os testes só rodam em banco local");

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const servico = createClient(API_URL, SERVICE_ROLE_KEY, opcoes);
const visitante = createClient(API_URL, ANON_KEY, opcoes);
const senha = randomUUID();
const p = {};
let destino, categoria;

async function criar(nome, papel = "advertiser", meta = {}) {
  const email = `${nome}@exemplo.test`;
  const { data, error } = await servico.auth.admin.createUser({
    email, password: senha, email_confirm: true,
    user_metadata: { name: nome, business_name: `Pousada ${nome}`, whatsapp: "5573999990000", terms_version: "teste", ...meta },
  });
  assert.ifError(error);
  if (papel !== "advertiser") assert.ifError((await servico.from("profiles").update({ role: papel }).eq("id", data.user.id)).error);
  const cliente = createClient(API_URL, ANON_KEY, opcoes);
  assert.ifError((await cliente.auth.signInWithPassword({ email, password: senha })).error);
  const { data: anunciante } = await servico.from("advertisers").select("id").eq("user_id", data.user.id).single();
  p[nome] = { id: data.user.id, anunciante: anunciante.id, c: cliente };
}

const anuncio = (dono, slug, extra = {}) => ({
  advertiser_id: p[dono].anunciante, destination_id: destino, category_id: categoria, title: "Anúncio de teste", slug, ...extra,
});
// Plano em dia, para os testes que publicam anúncios.
async function darPlano(anunciante, extra = {}) {
  const { data: plano } = await servico.from("plans").select("id").eq("name", "Destaque").single();
  assert.ifError((await servico.from("subscriptions").insert({ advertiser_id: anunciante, plan_id: plano.id, listing_limit: 50, start_date: "2026-01-01", expiration_date: "2099-01-01", payment_status: "paid", ...extra })).error);
}
const negado = (r, motivo) => assert.ok(r.error || r.data?.length === 0, `${motivo}: deveria ser negado, veio ${JSON.stringify(r.data)}`);
const feito = (r, n = 1) => { assert.ifError(r.error); assert.equal(r.data.length, n); return r.data; };

before(async () => {
  await criar("ana");
  await criar("bia");
  await criar("invasor", "advertiser", { role: "admin", status: "active" });
  await criar("editor", "editor");
  await criar("operador", "operator");
  await criar("chefe", "admin");
  await criar("chefe2", "admin");
  destino = (await servico.from("destinations").select("id").eq("slug", "trancoso").single()).data.id;
  categoria = (await servico.from("accommodation_categories").select("id").eq("slug", "pousada").single()).data.id;
  await darPlano(p.ana.anunciante);
  await darPlano(p.bia.anunciante);
});

test("dados iniciais: 4 destinos, 6 tipos, 18 itens e 2 planos", async () => {
  for (const [tabela, n] of [["destinations", 4], ["accommodation_categories", 6], ["amenities", 18], ["tourism_categories", 9], ["plans", 2], ["beaches", 27], ["attractions", 15]]) {
    feito(await visitante.from(tabela).select("id"), n);
  }
});

test("papel enviado no cadastro é ignorado", async () => {
  const [perfil] = feito(await p.invasor.c.from("profiles").select("role"));
  assert.equal(perfil.role, "advertiser");
});

test("visitante não lê nem escreve dados internos", async () => {
  for (const t of ["profiles", "advertisers", "subscriptions", "subscription_payments", "reports", "analytics", "audit_logs"]) {
    negado(await visitante.from(t).select("*"), `ler ${t}`);
  }
  negado(await visitante.from("destinations").insert({ name: "X", slug: "x" }).select(), "criar destino");
  negado(await visitante.from("destinations").update({ name: "X" }).eq("id", destino).select(), "editar destino");
  negado(await visitante.from("accommodations").insert(anuncio("ana", "do-visitante")).select(), "criar anúncio");
});

test("anunciante vê e edita só os próprios dados", async () => {
  feito(await p.ana.c.from("profiles").select("id"));
  feito(await p.ana.c.from("advertisers").select("id"));
  feito(await p.ana.c.from("advertisers").update({ business_name: "Nome novo" }).eq("id", p.ana.anunciante).select());
  negado(await p.ana.c.from("advertisers").update({ business_name: "Invadido" }).eq("id", p.bia.anunciante).select(), "editar outro");
  negado(await p.ana.c.from("profiles").update({ name: "Invadido" }).eq("id", p.bia.id).select(), "editar outro perfil");
  negado(await p.ana.c.from("advertisers").update({ user_id: p.bia.id }).eq("id", p.ana.anunciante).select(), "trocar o dono");
});

test("anunciante não muda o próprio papel, situação ou aceite", async () => {
  for (const mudanca of [{ role: "admin" }, { status: "suspended" }, { terms_accepted_at: "2020-01-01" }]) {
    negado(await p.ana.c.from("profiles").update(mudanca).eq("id", p.ana.id).select(), JSON.stringify(mudanca));
  }
  negado(await p.ana.c.from("advertisers").update({ status: "suspended" }).eq("id", p.ana.anunciante).select(), "situação");
});

test("anúncio só é publicado pela administração e volta para aprovação se mudar", async () => {
  negado(await p.ana.c.from("accommodations").insert(anuncio("ana", "a1", { status: "published" })).select(), "criar publicado");
  negado(await p.ana.c.from("accommodations").insert(anuncio("ana", "a1", { featured: true })).select(), "criar em destaque");
  negado(await p.ana.c.from("accommodations").insert(anuncio("bia", "a1")).select(), "criar em nome de outra");
  const [a] = feito(await p.ana.c.from("accommodations").insert(anuncio("ana", "a1", { status: "pending" })).select());
  negado(await p.ana.c.from("accommodations").update({ status: "published" }).eq("id", a.id).select(), "publicar");
  negado(await p.ana.c.from("accommodations").update({ featured: true }).eq("id", a.id).select(), "destacar");
  negado(await p.bia.c.from("accommodations").select("id").eq("id", a.id), "outra ver rascunho");
  negado(await p.editor.c.from("accommodations").update({ status: "published" }).eq("id", a.id).select(), "editor publicar");
  feito(await visitante.from("accommodations").select("id"), 0);

  feito(await p.operador.c.from("accommodations").update({ status: "published" }).eq("id", a.id).select());
  feito(await visitante.from("accommodations").select("id"));
  negado(await p.bia.c.from("accommodations").update({ title: "Invadido" }).eq("id", a.id).select(), "outra editar");
  negado(await p.bia.c.from("accommodation_images").insert({ accommodation_id: a.id, image_url: "x" }).select(), "outra pôr foto");

  let [r] = feito(await p.ana.c.from("accommodations").update({ nightly_price: 100, price_type: "from" }).eq("id", a.id).select());
  assert.equal(r.status, "published");
  [r] = feito(await p.ana.c.from("accommodations").update({ title: "Outro título" }).eq("id", a.id).select());
  assert.equal(r.status, "pending");
  feito(await visitante.from("accommodations").select("id"), 0);

  feito(await p.operador.c.from("accommodations").update({ status: "suspended" }).eq("id", a.id).select());
  negado(await p.ana.c.from("accommodations").update({ status: "draft" }).eq("id", a.id).select(), "sair da suspensão");
});

test("bloqueio tira o anúncio do ar e impede edição", async () => {
  const [a] = feito(await p.bia.c.from("accommodations").insert(anuncio("bia", "b1")).select());
  feito(await p.operador.c.from("accommodations").update({ status: "published" }).eq("id", a.id).select());
  feito(await visitante.from("accommodations").select("id").eq("id", a.id));
  feito(await p.operador.c.from("advertisers").update({ status: "blocked" }).eq("id", p.bia.anunciante).select());
  feito(await visitante.from("accommodations").select("id").eq("id", a.id), 0);
  negado(await p.bia.c.from("advertisers").update({ business_name: "Outro" }).eq("id", p.bia.anunciante).select(), "bloqueada editar");
  negado(await p.bia.c.from("accommodations").insert(anuncio("bia", "b2")).select(), "bloqueada criar");
});

test("conteúdo turístico: editor cuida, sem revisão não publica", async () => {
  const praia = { destination_id: destino, name: "Praia de teste", slug: "praia-de-teste" };
  negado(await p.ana.c.from("beaches").insert(praia).select(), "anunciante criar praia");
  negado(await p.operador.c.from("beaches").insert(praia).select(), "operador criar praia");
  const [b] = feito(await p.editor.c.from("beaches").insert(praia).select());
  const daVisita = () => visitante.from("beaches").select("id").eq("id", b.id);
  feito(await daVisita(), 0);
  negado(await p.editor.c.from("beaches").update({ status: "published" }).eq("id", b.id).select(), "publicar sem revisão");
  feito(await p.editor.c.from("beaches").update({ status: "published", reviewed_at: new Date().toISOString() }).eq("id", b.id).select());
  feito(await daVisita());

  const caminho = `${b.id}/${randomUUID()}.webp`;
  const foto = new Blob([new Uint8Array(64)], { type: "image/webp" });
  const enviar = (c, onde) => c.storage.from("turismo").upload(onde, foto, { contentType: foto.type });
  for (const [quem, c] of [["anunciante", p.ana.c], ["operador", p.operador.c], ["visitante", visitante]]) {
    assert.ok((await enviar(c, caminho)).error, `${quem} enviar foto do guia`);
  }
  assert.ok((await enviar(p.editor.c, "solta.webp")).error, "fora da pasta");
  assert.ifError((await enviar(p.editor.c, caminho)).error);
  const linha = { beach_id: b.id, alt_text: "Teste", credit: "Teste" };
  negado(await p.editor.c.from("beach_images").insert({ ...linha, image_url: "https://exemplo.test/x.webp" }).select(), "endereço de fora");
  feito(await p.editor.c.from("beach_images").insert({ ...linha, image_url: caminho }).select());
  feito(await visitante.from("beach_images").select("id").eq("beach_id", b.id));
  negado(await p.editor.c.from("advertisers").select("id").eq("id", p.ana.anunciante), "editor ver anunciante");
});

test("só o administrador principal dá papéis, e não a si mesmo", async () => {
  negado(await p.operador.c.from("profiles").update({ role: "admin" }).eq("id", p.operador.id).select(), "operador virar admin");
  negado(await p.operador.c.from("profiles").update({ role: "editor" }).eq("id", p.ana.id).select(), "operador dar papel");
  negado(await p.chefe.c.from("profiles").update({ role: "editor" }).eq("id", p.chefe.id).select(), "admin mudar o próprio");
  feito(await p.chefe.c.from("profiles").update({ role: "editor" }).eq("id", p.chefe2.id).select());
  feito(await p.chefe.c.from("profiles").update({ status: "blocked", role: "admin" }).eq("id", p.chefe2.id).select());
  negado(await p.chefe2.c.from("profiles").update({ role: "admin" }).eq("id", p.ana.id).select(), "admin bloqueado");
});

test("assinatura: anunciante só consulta a sua", async () => {
  const [plano] = feito(await p.chefe.c.from("plans").insert({ name: "Teste", price_quarterly: 1, price_semiannual: 1, price_annual: 1 }).select());
  const s = { advertiser_id: p.ana.anunciante, plan_id: plano.id, start_date: "2026-01-01", expiration_date: "2026-02-01" };
  negado(await p.ana.c.from("subscriptions").insert(s).select(), "anunciante criar assinatura");
  const [ass] = feito(await p.chefe.c.from("subscriptions").insert(s).select());
  feito(await p.ana.c.from("subscriptions").select("id").eq("id", ass.id));
  negado(await p.invasor.c.from("subscriptions").select("id").eq("id", ass.id), "ver assinatura alheia");
  negado(await p.ana.c.from("subscriptions").update({ expiration_date: "2030-01-01" }).eq("id", ass.id).select(), "estender");
});

test("mudanças ficam registradas, sem dados pessoais, e só o admin lê", async () => {
  const { data, error } = await p.chefe.c.from("audit_logs").select("*").eq("table_name", "advertisers").eq("action", "update");
  assert.ifError(error);
  assert.ok(data.some((l) => l.actor_id === p.operador.id && l.old_values.status === "active" && l.new_values.status === "blocked"));
  assert.ok(!JSON.stringify(data).includes("Pousada") && !JSON.stringify(data).includes("5573"));
  negado(await p.operador.c.from("audit_logs").select("id"), "operador ler registro");
});

test("cadastro sem aceite dos termos é recusado", async () => {
  const { error } = await visitante.auth.signUp({
    email: "sem-termos@exemplo.test", password: senha,
    options: { data: { name: "Sem termos", business_name: "X Y", whatsapp: "5573999990000" } },
  });
  assert.ok(error);
});

test("fotos: só a dona e a equipe enviam, no lugar certo e no formato certo", async () => {
  const [a] = feito(await p.ana.c.from("accommodations").insert(anuncio("ana", "com-fotos")).select());
  const foto = new Blob([new Uint8Array(64)], { type: "image/webp" });
  const caminho = () => `${a.id}/${randomUUID()}.webp`;
  const enviar = (c, onde, arquivo = foto) => c.storage.from("anuncios").upload(onde, arquivo, { contentType: arquivo.type });
  const minha = caminho();
  assert.ifError((await enviar(p.ana.c, minha)).error);
  assert.ifError((await enviar(p.operador.c, caminho())).error);
  for (const [quem, c] of [["outra", p.invasor.c], ["visitante", visitante], ["editor", p.editor.c]]) {
    assert.ok((await enviar(c, caminho())).error, `${quem} enviar`);
  }
  assert.ok((await enviar(p.ana.c, "solta.webp")).error, "fora da pasta");
  assert.ok((await enviar(p.ana.c, caminho(), new Blob(["<script>"], { type: "text/html" }))).error, "formato");
  assert.ok((await enviar(p.ana.c, caminho(), new Blob([new Uint8Array(3145729)], { type: "image/webp" }))).error, "tamanho");
  await p.invasor.c.storage.from("anuncios").remove([minha]);
  assert.equal((await fetch(visitante.storage.from("anuncios").getPublicUrl(minha).data.publicUrl)).status, 200);

  negado(await p.ana.c.from("accommodation_images").insert({ accommodation_id: a.id, image_url: "https://exemplo.test/x.webp" }).select(), "endereço de fora");
  feito(await p.ana.c.from("accommodation_images").insert({ accommodation_id: a.id, image_url: minha }).select());
  feito(await p.operador.c.from("accommodations").update({ status: "published" }).eq("id", a.id).select());
  feito(await p.ana.c.from("accommodation_images").update({ display_order: 5 }).eq("image_url", minha).select());
  const [depois] = feito(await p.ana.c.from("accommodations").select("status").eq("id", a.id));
  assert.equal(depois.status, "pending");
});

test("recado, contato, acessos e denúncias", async () => {
  const [a] = feito(await p.ana.c.from("accommodations").insert(anuncio("ana", "contato")).select());
  negado(await p.ana.c.from("accommodations").update({ review_note: "x" }).eq("id", a.id).select(), "dona escrever recado");
  negado(await visitante.rpc("listing_contact", { listing: a.id }), "contato de rascunho");
  const queixa = { listing: a.id, reason: "golpe", description: "Descrição de teste", contact: "" };
  assert.ok((await visitante.rpc("report_listing", queixa)).error, "denunciar rascunho");
  feito(await p.operador.c.from("accommodations").update({ status: "draft", review_note: "Falta foto" }).eq("id", a.id).select());
  const [publicado] = feito(await p.operador.c.from("accommodations").update({ status: "published" }).eq("id", a.id).select());
  assert.equal(publicado.review_note, null);

  const [contato] = feito(await visitante.rpc("listing_contact", { listing: a.id }));
  assert.deepEqual(Object.keys(contato).sort(), ["business_name", "whatsapp"]);
  for (const c of [visitante, p.ana.c, p.operador.c]) assert.ifError((await c.rpc("track_listing", { listing: a.id, event: "view" })).error);
  feito(await p.ana.c.from("analytics").select("id").eq("accommodation_id", a.id));
  negado(await p.invasor.c.from("analytics").select("id").eq("accommodation_id", a.id), "ver acessos de outra");
  assert.ifError((await visitante.rpc("report_listing", queixa)).error);
  negado(await p.ana.c.from("reports").select("id"), "anunciante ler denúncia");
  feito(await p.operador.c.from("reports").update({ status: "closed" }).eq("accommodation_id", a.id).select());
});

test("avaliações: visitante envia, equipe aprova e ninguém muda o texto", async () => {
  const { data: [praia] } = await servico.from("beaches").select("id").eq("slug", "espelho");
  const { data: [rascunho] } = await servico.from("beaches").select("id").eq("status", "draft").limit(1);
  const envio = { place_type: "beach", place: praia.id, stars: 5, author: "Visitante", message: "Texto de teste da avaliação" };
  const enviar = (c, extra = {}) => c.rpc("submit_review", { ...envio, ...extra });
  for (const ruim of [{ stars: 0 }, { stars: 6 }, { author: " " }, { message: "curto" }, { message: "x".repeat(1001) }, { place_type: "outro" }, { place_type: "attraction" }, { place: rascunho.id }]) {
    assert.ok((await enviar(visitante, ruim)).error, JSON.stringify(ruim).slice(0, 80));
  }
  negado(await visitante.from("reviews").insert({ beach_id: praia.id, rating: 5, author_name: "Direto", comment: "Inserção direta", status: "published" }).select(), "inserir direto");
  assert.ifError((await enviar(visitante)).error);

  const daqui = (c) => c.from("reviews").select("id, status").eq("beach_id", praia.id);
  negado(await daqui(visitante), "visitante ver pendente");
  negado(await daqui(p.ana.c), "anunciante ver pendente");
  const [a] = feito(await daqui(p.editor.c));
  assert.equal(a.status, "pending");
  const publicar = (c) => c.from("reviews").update({ status: "published" }).eq("id", a.id).select("id");
  negado(await publicar(visitante), "visitante aprovar");
  negado(await publicar(p.ana.c), "anunciante aprovar");
  negado(await p.chefe.c.from("reviews").update({ comment: "Texto trocado pela equipe" }).eq("id", a.id).select("id"), "mudar o texto");
  negado(await p.chefe.c.from("reviews").update({ rating: 1 }).eq("id", a.id).select("id"), "mudar a nota");
  feito(await publicar(p.operador.c));
  feito(await daqui(visitante));
  feito(await p.editor.c.from("reviews").update({ status: "rejected" }).eq("id", a.id).select("id"));
  negado(await daqui(visitante), "visitante ver recusada");

  for (let i = 1; i < 10; i++) assert.ifError((await enviar(visitante)).error);
  assert.equal((await enviar(visitante)).error?.code, "54000");
});

test("painel: equipe cadastra anunciante sem conta, e cada papel vê só o que pode", async () => {
  const novo = { business_name: "Pousada sem conta", whatsapp: "5573999990000", authorized_at: new Date().toISOString() };
  const cadastrar = (c, extra = {}) => c.from("advertisers").insert({ ...novo, ...extra }).select("id");
  for (const [quem, c] of [["visitante", visitante], ["anunciante", p.ana.c], ["editor", p.editor.c]]) negado(await cadastrar(c), `${quem} cadastrar`);
  negado(await cadastrar(p.operador.c, { authorized_at: null }), "sem autorização");
  negado(await cadastrar(p.operador.c, { user_id: p.editor.id }), "em nome de uma conta");
  const [a] = feito(await cadastrar(p.operador.c));
  negado(await p.operador.c.from("advertisers").update({ user_id: p.editor.id }).eq("id", a.id).select("id"), "ligar a uma conta");
  negado(await p.ana.c.from("advertisers").select("id").eq("id", a.id), "anunciante ver");
  await darPlano(a.id);
  const linha = { advertiser_id: a.id, destination_id: destino, category_id: categoria, title: "Da equipe", slug: "da-equipe", status: "published", featured: true };
  const [h] = feito(await p.operador.c.from("accommodations").insert(linha).select("id"));
  feito(await visitante.from("accommodations").select("id").eq("id", h.id));
  feito(await visitante.rpc("listing_contact", { listing: h.id }));
  feito(await p.operador.c.from("advertisers").update({ status: "suspended" }).eq("id", a.id).select("id"));
  feito(await visitante.from("accommodations").select("id").eq("id", h.id), 0);

  const resumo = async (c) => (await c.rpc("admin_summary"));
  const doOperador = await resumo(p.operador.c);
  assert.ifError(doOperador.error);
  assert.ok(doOperador.data.advertisers > 1 && doOperador.data.by_destination.length === 4 && doOperador.data.by_category.length === 6);
  assert.equal((await resumo(p.editor.c)).data.reports_open, 0);
  for (const c of [visitante, p.ana.c]) assert.ok((await resumo(c)).error);

  const equipe = (c, search_email) => c.rpc("admin_team", { search_email });
  assert.ok((await equipe(p.chefe.c)).data.every((x) => x.role !== "advertiser"));
  assert.ok((await equipe(p.chefe.c, "Ana@exemplo.test")).data.some((x) => x.id === p.ana.id));
  for (const c of [visitante, p.ana.c, p.editor.c, p.operador.c]) assert.ok((await equipe(c, "ana@exemplo.test")).error);

  negado(await p.operador.c.from("plans").update({ price_annual: 1 }).eq("name", "Destaque").select("id"), "operador mudar preço");
  negado(await p.operador.c.from("destinations").update({ description: "x" }).eq("id", destino).select("id"), "operador mudar destino");
  negado(await p.ana.c.from("accommodations").delete().eq("id", h.id).select("id"), "anunciante excluir");
  feito(await p.operador.c.from("accommodations").delete().eq("id", h.id).select("id"));
});

test("cópia de segurança: só o administrador principal lê os e-mails de login", async () => {
  for (const c of [visitante, p.ana.c, p.editor.c, p.operador.c]) negado(await c.rpc("backup_accounts"), "ler contas");
  const { data, error } = await p.chefe.c.rpc("backup_accounts");
  assert.ifError(error);
  assert.ok(data.some((c) => c.id === p.ana.id && c.email === "ana@exemplo.test"));
});

test("assinaturas: vagas grátis, pedido, Pix confirmado só pelo principal e limites", async () => {
  await criar("cris");
  const { c, anunciante } = p.cris;
  const [h] = feito(await c.from("accommodations").insert(anuncio("cris", "da-cris", { status: "pending" })).select("id"));
  const publicar = (id = h.id) => p.operador.c.from("accommodations").update({ status: "published" }).eq("id", id).select("id, featured");
  const plano = async (nome) => (await visitante.from("plans").select("id").eq("name", nome).single()).data.id;
  const destaque = await plano("Destaque");

  assert.equal((await publicar()).error?.message, "plan required");
  negado(await c.from("subscriptions").insert({ advertiser_id: anunciante, plan_id: destaque, start_date: "2026-01-01", expiration_date: "2099-01-01", payment_status: "paid" }).select(), "criar assinatura direto");
  assert.ok((await visitante.rpc("start_trial")).error, "visitante iniciar");
  assert.ok((await p.operador.c.rpc("start_trial", { target: anunciante })).error, "operador iniciar para outro");
  const antes = (await visitante.rpc("trial_slots_left")).data;
  assert.ifError((await c.rpc("start_trial")).error);
  assert.equal((await visitante.rpc("trial_slots_left")).data, antes - 1);
  assert.ok((await c.rpc("start_trial")).error, "grátis duas vezes");
  assert.equal(feito(await publicar())[0].featured, false);
  feito(await visitante.from("accommodations").select("id").eq("id", h.id));
  const [outro] = feito(await c.from("accommodations").insert(anuncio("cris", "outro-da-cris", { status: "pending" })).select("id"));
  assert.equal((await publicar(outro.id)).error?.message, "listing limit reached");

  assert.ok((await c.rpc("request_plan", { plan: destaque, plan_period: "annual", custom_amount: 1 })).error, "escolher o preço");
  assert.ifError((await c.rpc("request_plan", { plan: destaque, plan_period: "annual" })).error);
  assert.ifError((await c.rpc("request_plan", { plan: destaque, plan_period: "quarterly" })).error);
  const [pg] = feito(await c.from("subscription_payments").select("id, amount"));
  assert.equal(Number(pg.amount), 179.9);
  negado(await p.ana.c.from("subscription_payments").select("id").eq("id", pg.id), "outra ver pagamento");
  negado(await c.from("subscription_payments").update({ status: "paid" }).eq("id", pg.id).select(), "marcar pago");
  const confirmar = (cliente, expected = pg.amount) => cliente.rpc("confirm_payment", { payment: pg.id, expected, start_now: true });
  for (const cliente of [visitante, c, p.operador.c, p.editor.c]) assert.ok((await confirmar(cliente)).error, "só o principal confirma");
  assert.ok((await confirmar(p.chefe.c, 1)).error, "valor diferente");
  assert.ifError((await confirmar(p.chefe.c)).error);
  assert.ok((await confirmar(p.chefe.c)).error, "confirmar duas vezes");
  assert.equal(feito(await visitante.from("accommodations").select("featured").eq("id", h.id))[0].featured, true);

  // Vencido há mais de 5 dias sai do ar, mas continua guardado.
  await servico.from("subscriptions").update({ start_date: "2026-01-01", expiration_date: "2026-02-01" }).eq("advertiser_id", anunciante).throwOnError();
  feito(await visitante.from("accommodations").select("id").eq("id", h.id), 0);
  assert.equal(feito(await c.from("accommodations").select("status").eq("id", h.id))[0].status, "published");

  const pix = (cliente, pix_key) => cliente.from("commercial_settings").update({ pix_key, pix_holder: "EMPRESA" }).eq("only_row", true).select("id");
  negado(await visitante.from("commercial_settings").select("pix_key"), "visitante ver a chave");
  for (const cliente of [c, p.operador.c]) negado(await pix(cliente, "a@exemplo.test"), "mudar a chave Pix");
  assert.ok((await pix(p.chefe.c, "12345678901")).error, "CPF como chave");
  feito(await pix(p.chefe.c, "123e4567-e89b-12d3-a456-426614174000"));
});

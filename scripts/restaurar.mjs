// Prepara a restauração de uma cópia de segurança em um projeto novo do Supabase.
// Uso: descompacte o ZIP, aplique as migrações no projeto novo e rode
//   node scripts/restaurar.mjs <pasta da cópia> restaurar.sql
// Depois execute restaurar.sql no banco novo e envie as pastas de fotos/ para o Storage.
// Com API_URL e SERVICE_ROLE_KEY no ambiente, as fotos também são enviadas.
// As senhas não estão na cópia: cada pessoa cria outra em "Esqueci minha senha".
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const [pasta, saida] = process.argv.slice(2);
const ler = (nome) => readFileSync(join(pasta, "dados", `${nome}.json`), "utf8");
const texto = (json) => { const marca = `$c${randomUUID().replaceAll("-", "")}$`; return `${marca}${json}${marca}`; };
const tabelas = readdirSync(join(pasta, "dados")).map((f) => f.replace(".json", "")).filter((t) => t !== "contas");

writeFileSync(saida, `begin;
do $$ begin
  if exists (select 1 from public.profiles) or exists (select 1 from public.accommodations) then
    raise exception 'Este banco já tem contas ou anúncios. Restaure só em um projeto novo.';
  end if;
end $$;
-- Sem gatilhos: os dados voltam como estavam, sem e-mails nem registros novos.
set local session_replication_role = replica;
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', c.id, 'authenticated', 'authenticated', c.email, '', c.confirmed_at, c.created_at, now(),
  '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''
from json_to_recordset(${texto(ler("contas"))}) as c(id uuid, email text, confirmed_at timestamptz, created_at timestamptz);
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', u.email_confirmed_at is not null), 'email', u.created_at, now()
from auth.users u;
truncate ${tabelas.map((t) => `public.${t}`).join(", ")};
${tabelas.map((t) => `insert into public.${t} overriding system value select * from json_populate_recordset(null::public.${t}, ${texto(ler(t))});`).join("\n")}
${["analytics", "audit_logs"].map((t) => `select setval(pg_get_serial_sequence('public.${t}', 'id'), coalesce(max(id), 0) + 1, false) from public.${t};`).join("\n")}
commit;
`);
console.log(`${saida}: ${tabelas.length} tabelas`);

const { API_URL, SERVICE_ROLE_KEY } = process.env;
const fotos = existsSync(join(pasta, "fotos")) ? readdirSync(join(pasta, "fotos"), { recursive: true }).map((f) => String(f).replaceAll("\\", "/")).filter((f) => extname(f)) : [];
if (API_URL && SERVICE_ROLE_KEY) {
  const { createClient } = await import("@supabase/supabase-js");
  const { storage } = createClient(API_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  for (const foto of fotos) {
    const [balde, ...caminho] = foto.split("/");
    const { error } = await storage.from(balde).upload(caminho.join("/"), readFileSync(join(pasta, "fotos", foto)), { contentType: foto.endsWith(".webp") ? "image/webp" : "image/jpeg", upsert: true });
    if (error) throw new Error(`${foto}: ${error.message}`);
  }
  console.log(`${fotos.length} fotos enviadas`);
} else console.log(`${fotos.length} fotos para enviar ao Storage`);

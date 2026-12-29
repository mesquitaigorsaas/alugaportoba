// Confere de fora se o site e o banco estão de pé e se os dados particulares seguem fechados.
// Roda sozinho no GitHub (vigia.yml). Se falhar, o GitHub avisa o dono por e-mail.
const site = process.env.SITE_URL.replace(/\/$/, "");
const banco = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = { apikey: process.env.NEXT_PUBLIC_SUPABASE_KEY };
const pedir = (url, headers) => fetch(url, { headers, signal: AbortSignal.timeout(20_000) });

async function pagina(caminho, marca) {
  const r = await pedir(site + caminho);
  if (!r.ok) throw new Error(`respondeu ${r.status}`);
  if (!(await r.text()).includes(marca)) throw new Error(`abriu sem "${marca}"`);
}

const testes = {
  "página inicial": () => pagina("/", "Encontre sua hospedagem"),
  "busca de hospedagens": () => pagina("/hospedagens/", "Busque sua hospedagem"),
  "ficha do guia": () => pagina("/praias/trancoso/espelho/", "Como chegar"),
  "mapa do site": () => pagina("/sitemap.xml", "/praias/trancoso/espelho/"),
  "guia no banco": async () => {
    const r = await pedir(`${banco}/rest/v1/beaches?select=slug&status=eq.published`, chave);
    if (!r.ok || !(await r.json()).length) throw new Error(`respondeu ${r.status} ou veio vazio`);
  },
  "login": async () => {
    const r = await pedir(`${banco}/auth/v1/health`, chave);
    if (!r.ok) throw new Error(`respondeu ${r.status}`);
  },
  ...Object.fromEntries(["profiles", "advertisers", "subscriptions", "subscription_payments", "reports", "audit_logs"].map((t) => [`${t} fechada para visitantes`, async () => {
    const r = await pedir(`${banco}/rest/v1/${t}?select=*&limit=1`, chave);
    if (r.ok) throw new Error("um visitante conseguiu ler");
    if (![401, 403].includes(r.status)) throw new Error(`resposta inesperada ${r.status}`);
  }])),
};

async function conferir([nome, teste]) {
  for (let vez = 1; ; vez++) {
    try { await teste(); console.log(`ok: ${nome}`); return true; } catch (erro) {
      if (vez === 3) { console.error(`::error::${nome}: ${erro.message}`); return false; }
      await new Promise((r) => setTimeout(r, 10_000));
    }
  }
}

const certos = await Promise.all(Object.entries(testes).map(conferir));
if (certos.includes(false)) process.exitCode = 1;

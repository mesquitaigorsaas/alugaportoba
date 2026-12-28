"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CAMPOS_ASSINATURA, momento, mostrarData, nomesDosPeriodos, somarDias, vigente, type Ajustes, type Assinatura, type Momento } from "@/lib/assinaturas";
import { reais } from "@/lib/planos";
import { linkWhatsApp } from "@/lib/site";
import { lerTelefone, supabase } from "@/lib/supabase";
import { botaoEscuro } from "../blocos";
import { AindaFechado, Aviso, Campo, Enviar, linkTexto, SoEquipe, useAcesso } from "../conta/comum";

type Linha = Assinatura & { advertisers: { id: string; business_name: string; whatsapp: string } };
type Recado = { tipo: "ok" | "erro"; texto: string } | null;
const LIMITE = 500;
const grupos: { titulo: string; momentos: Momento[]; vazio?: string }[] = [
  { titulo: "Pagamentos para confirmar", momentos: ["pedido"], vazio: "Nenhum pagamento esperando." },
  { titulo: "Vencidas há até 5 dias", momentos: ["tolerancia"] },
  { titulo: "Vencem em até 7 dias", momentos: ["vencendo"], vazio: "Nenhuma assinatura perto de vencer." },
  { titulo: "Em dia", momentos: ["em-dia", "futura"], vazio: "Nenhuma assinatura em dia." },
  { titulo: "Fora do ar por vencimento", momentos: ["vencida"] },
  { titulo: "Encerradas", momentos: ["encerrada"] },
];

export function Assinaturas() {
  const acesso = useAcesso();
  const [lista, setLista] = useState<Linha[] | null>(null);
  const [ajustes, setAjustes] = useState<Ajustes | null>(null);
  const [vagas, setVagas] = useState(0);
  const [falhou, setFalhou] = useState(false);
  const [recado, setRecado] = useState<Recado>(null);
  const [ocupado, setOcupado] = useState(false);

  const abrir = useCallback(async () => {
    if (!supabase || !acesso.equipe) return;
    const [a, j, v] = await Promise.all([
      supabase.from("subscriptions").select(`${CAMPOS_ASSINATURA}, advertisers(id, business_name, whatsapp)`).order("expiration_date", { ascending: false }).limit(LIMITE).overrideTypes<Linha[], { merge: false }>(),
      supabase.from("commercial_settings").select("id, pix_key, pix_holder, trial_days, trial_slots").single<Ajustes>(),
      supabase.rpc("trial_slots_left"),
    ]);
    setFalhou(Boolean(a.error || j.error || v.error));
    setLista(a.data);
    setAjustes(j.data);
    setVagas(Number(v.data ?? 0));
  }, [acesso.equipe]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  if (!supabase) return <AindaFechado />;
  const banco = supabase;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (!acesso.carregando && !acesso.equipe) return <SoEquipe />;
  if (!lista || !ajustes) return <p role="status" className="text-lg">Abrindo…</p>;

  async function fazer(funcao: string, dados: object, certo: (resposta: unknown) => string) {
    setOcupado(true);
    const { data, error } = await banco.rpc(funcao, dados);
    await abrir();
    setOcupado(false);
    setRecado(error ? { tipo: "erro", texto: error.code === "40001" ? "Este pedido mudou depois que você abriu a página. Confira de novo." : "Não conseguimos concluir. Tente de novo." } : { tipo: "ok", texto: certo(data) });
  }

  function confirmar(e: React.FormEvent<HTMLFormElement>, a: Linha) {
    e.preventDefault();
    const p = a.subscription_payments.find((x) => x.status === "pending")!;
    if (!window.confirm(`O Pix de ${reais(Number(p.amount))} de “${a.advertisers.business_name}” caiu na conta?`)) return;
    void fazer("confirm_payment", { payment: p.id, expected: p.amount, start_now: new FormData(e.currentTarget).get("inicio") === "hoje" },
      (fim) => `Pagamento confirmado. O plano de “${a.advertisers.business_name}” vale até ${mostrarData(String(fim))}.`);
  }

  function encerrar(a: Linha) {
    const pago = a.payment_status === "paid";
    if (!window.confirm(pago ? `Encerrar o plano de “${a.advertisers.business_name}” agora? Sem outro plano em dia, o anúncio sai do ar.` : `Cancelar o pedido de “${a.advertisers.business_name}”?`)) return;
    const devolvido = pago && a.period !== "trial" && window.confirm("O valor foi devolvido? OK para sim, Cancelar para não. O site só registra: a devolução é feita no banco.");
    void fazer("cancel_subscription", { subscription: a.id, refunded: devolvido }, () => pago ? "Plano encerrado." : "Pedido cancelado.");
  }

  return (
    <div className="space-y-14 text-lg">
      <div className="space-y-5">
        <p>Vagas do período grátis: <strong>{vagas} de {ajustes.trial_slots}</strong> ainda livres.</p>
        {!acesso.principal && <p>Só o administrador principal confirma pagamentos e muda planos.</p>}
        {acesso.principal && !ajustes.pix_key && <Aviso tipo="erro">Falta cadastrar a chave Pix. <a href="#pix" className={linkTexto}>Cadastrar agora</a></Aviso>}
        {recado && <Aviso tipo={recado.tipo}>{recado.texto}</Aviso>}
      </div>

      {grupos.map((g) => {
        const linhas = lista.filter((a) => g.momentos.includes(momento(a)));
        if (linhas.length === 0 && !g.vazio) return null;
        return (
          <section key={g.titulo} className="max-w-4xl">
            <h2 className="text-2xl font-bold">{g.titulo}{linhas.length > 0 && ` (${linhas.length})`}</h2>
            {linhas.length === 0 ? <p className="mt-3">{g.vazio}</p> : (
              <ul className="mt-3 divide-y divide-tinta/15 border-y border-tinta/15">
                {linhas.map((a) => {
                  const pedido = momento(a) === "pedido";
                  const valor = a.subscription_payments[0] && reais(Number(a.subscription_payments[0].amount));
                  const emVigor = pedido ? vigente(lista.filter((x) => x.advertisers.id === a.advertisers.id)) : null;
                  return (
                    <li key={a.id} className="py-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                        <Link href={`/admin/anunciantes?id=${a.advertisers.id}`} className={`${linkTexto} text-xl break-words`}>{a.advertisers.business_name}</Link>
                        {valor && <strong className="tabular-nums">{valor}</strong>}
                      </div>
                      <p>{a.plans?.name}, {nomesDosPeriodos[a.period]}{pedido ? `, pedido em ${mostrarData(a.created_at)}` : a.payment_status === "pending" ? ", pedido cancelado" : `, de ${mostrarData(a.start_date)} a ${mostrarData(a.expiration_date)}`}{a.payment_status === "refunded" && ", valor devolvido"}.</p>
                      {momento(a) === "tolerancia" && <p>Sai do ar depois de {mostrarData(somarDias(a.expiration_date, 5))}.</p>}
                      {acesso.principal && pedido && (
                        <form onSubmit={(e) => confirmar(e, a)} className="mt-3 space-y-3">
                          {emVigor && (
                            <fieldset className="flex flex-wrap gap-x-6">
                              <legend>O plano novo começa:</legend>
                              <label className="flex min-h-11 items-center gap-2"><input type="radio" name="inicio" value="depois" defaultChecked className="size-5 accent-mar" />depois do atual, que vai até {mostrarData(emVigor.expiration_date)}</label>
                              <label className="flex min-h-11 items-center gap-2"><input type="radio" name="inicio" value="hoje" className="size-5 accent-mar" />hoje</label>
                            </fieldset>
                          )}
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                            <button type="submit" disabled={ocupado} className={botaoEscuro}>Confirmar pagamento</button>
                            <button type="button" disabled={ocupado} onClick={() => encerrar(a)} className={`${linkTexto} min-h-11`}>Cancelar pedido</button>
                          </div>
                        </form>
                      )}
                      {["pedido", "vencendo", "tolerancia", "vencida"].includes(momento(a)) && (
                        <a className={`${linkTexto} mr-6 inline-flex min-h-11 items-center`} target="_blank" rel="noopener" href={linkWhatsApp(pedido ? "Olá! Aqui é do Aluga Porto. Sobre o pagamento do seu plano:" : `Olá! Aqui é do Aluga Porto. O seu plano ${a.plans?.name ?? ""} ${momento(a) === "vencendo" ? "vence" : "venceu"} em ${mostrarData(a.expiration_date)}. Quer renovar?`, a.advertisers.whatsapp)}>Falar no WhatsApp</a>
                      )}
                      {acesso.principal && ["em-dia", "vencendo", "tolerancia", "futura"].includes(momento(a)) && <button type="button" disabled={ocupado} onClick={() => encerrar(a)} className={`${linkTexto} min-h-11`}>Encerrar plano</button>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      {lista.length === LIMITE && <p>Mostrando as {LIMITE} assinaturas mais recentes.</p>}
      {acesso.principal && <FormularioAjustes key={JSON.stringify(ajustes)} ajustes={ajustes} aoSalvar={async () => { await abrir(); setRecado({ tipo: "ok", texto: "Ajustes salvos." }); window.scrollTo({ top: 0 }); }} />}
    </div>
  );
}

/** Aceita chave aleatória, e-mail, celular ou CNPJ. CPF fica de fora: a chave aparece para os anunciantes. */
function lerChave(texto: string) {
  const t = texto.trim().toLowerCase();
  if (t.includes("@") || /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(t)) return t;
  const numeros = t.replace(/\D/g, "");
  if (numeros.length === 14) return numeros;
  if (!/^[(+]/.test(t)) return null;
  const telefone = lerTelefone(t);
  return telefone && `+${telefone}`;
}

function FormularioAjustes({ ajustes, aoSalvar }: { ajustes: Ajustes; aoSalvar: () => Promise<void> }) {
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    const chave = texto("chave") ? lerChave(texto("chave")) : "";
    if (chave === null) return setErro("Confira a chave. Use a chave aleatória, um e-mail, o CNPJ ou o celular com DDD entre parênteses. CPF não é aceito, porque os anunciantes veem a chave.");
    if (chave && !texto("titular")) return setErro("Informe o nome que aparece no Pix.");
    setErro("");
    setEnviando(true);
    const { data, error } = await supabase!.from("commercial_settings")
      .update({ pix_key: chave || null, pix_holder: texto("titular") || null, trial_days: Number(texto("dias")), trial_slots: Number(texto("vagas")) }).eq("id", ajustes.id).select("id");
    setEnviando(false);
    if (error || data.length !== 1) setErro("Não conseguimos salvar. Confira os dados e tente de novo.");
    else await aoSalvar();
  }

  return (
    <section id="pix" className="max-w-2xl scroll-mt-28">
      <h2 className="text-2xl font-bold">Pix e período grátis</h2>
      <form method="post" onSubmit={salvar} className="mt-4 space-y-5">
        <Campo rotulo="Chave Pix" name="chave" maxLength={77} defaultValue={ajustes.pix_key ?? ""} ajuda="Prefira a chave aleatória da conta da empresa. Os anunciantes veem esta chave." />
        <Campo rotulo="Nome que aparece no Pix" name="titular" minLength={2} maxLength={25} defaultValue={ajustes.pix_holder ?? ""} ajuda="Até 25 letras." />
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo rotulo="Dias grátis" name="dias" type="number" min={1} max={365} defaultValue={ajustes.trial_days} required />
          <Campo rotulo="Vagas grátis no total" name="vagas" type="number" min={0} max={1000} defaultValue={ajustes.trial_slots} required />
        </div>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Enviar enviando={enviando}>Salvar ajustes</Enviar>
      </form>
    </section>
  );
}

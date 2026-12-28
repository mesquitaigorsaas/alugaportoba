"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { lerPreco } from "@/lib/anuncios";
import { CAMPOS_ASSINATURA, hoje, momento, mostrarData, nomesDosPeriodos, pixCopiaECola, somarDias, vigente, type Ajustes, type Assinatura } from "@/lib/assinaturas";
import { CAMPOS_PLANO, periodos, reais, type Plano } from "@/lib/planos";
import { linkWhatsApp } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha, botaoSol } from "../blocos";
import { Certo } from "../icones";
import { AindaFechado, Aviso, Campo, Enviar, linkTexto, SoEquipe, useAcesso } from "./comum";

type Dados = { assinaturas: Assinatura[]; planos: Plano[]; ajustes: Ajustes; vagas: number };
const codigos = { price_quarterly: "quarterly", price_semiannual: "semiannual", price_annual: "annual" } as const;
const nomes = { pedido: "Aguardando pagamento", futura: "Já paga, ainda não começou", "em-dia": "Em dia", vencendo: "Em dia, perto de vencer", tolerancia: "Venceu, em tolerância", vencida: "Vencida", encerrada: "Encerrada" };

export function MeuPlano() {
  const acesso = useAcesso();
  if (!supabase) return <AindaFechado />;
  if (acesso.falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (acesso.carregando) return <p role="status" className="text-lg">Abrindo…</p>;
  if (!acesso.anunciante) return <SoEquipe>Esta conta não tem um cadastro de anunciante ativo.</SoEquipe>;
  return (
    <div className="space-y-10">
      <PlanoDoAnunciante anunciante={acesso.anunciante} />
      <p className="text-lg"><Link href="/conta" className={linkTexto}>Voltar à minha conta</Link></p>
    </div>
  );
}

/** A mesma tela serve ao anunciante e, com `principal`, ao administrador que cuida do cadastro. */
export function PlanoDoAnunciante({ anunciante, principal = false }: { anunciante: string; principal?: boolean }) {
  const [d, setD] = useState<Dados | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [recado, setRecado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [trocar, setTrocar] = useState(false);

  const abrir = useCallback(async () => {
    const [a, p, j, v] = await Promise.all([
      supabase!.from("subscriptions").select(CAMPOS_ASSINATURA).eq("advertiser_id", anunciante).order("created_at", { ascending: false }).overrideTypes<Assinatura[], { merge: false }>(),
      supabase!.from("plans").select(CAMPOS_PLANO).eq("status", "published").order("display_order").overrideTypes<Plano[], { merge: false }>(),
      supabase!.from("commercial_settings").select("id, pix_key, pix_holder, trial_days, trial_slots").single<Ajustes>(),
      supabase!.rpc("trial_slots_left"),
    ]);
    if (a.error || p.error || j.error || v.error) setFalhou(true);
    else setD({ assinaturas: a.data, planos: p.data, ajustes: j.data, vagas: Number(v.data) });
  }, [anunciante]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  if (falhou) return <Aviso tipo="erro">Não conseguimos abrir o plano. Recarregue a página.</Aviso>;
  if (!d) return <p role="status" className="text-lg">Abrindo o plano…</p>;

  const alvo = principal ? { target: anunciante } : {};
  const atual = vigente(d.assinaturas);
  const pedido = d.assinaturas.find((a) => momento(a) === "pedido");
  const proxima = d.assinaturas.find((a) => momento(a) === "futura");
  const historico = d.assinaturas.filter((a) => a !== atual && a !== pedido && a !== proxima);
  const temGratis = d.vagas > 0 && !d.assinaturas.some((a) => a.payment_status !== "pending");
  const planoGratis = d.planos.find((p) => p.offer);

  async function fazer(funcao: string, dados: object, certo: string) {
    setOcupado(true);
    setRecado(null);
    const { error } = await supabase!.rpc(funcao, dados);
    await abrir();
    setOcupado(false);
    setTrocar(false);
    setRecado(error ? { tipo: "erro", texto: "Não conseguimos concluir. Confira os dados e tente de novo." } : { tipo: "ok", texto: certo });
  }

  function pedir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    const valor = texto("valor") ? lerPreco(texto("valor")) : undefined;
    if (valor === null) return setRecado({ tipo: "erro", texto: "Confira o valor combinado. Use só números, como 99,90." });
    void fazer("request_plan", {
      plan: texto("plano"), plan_period: texto("periodo"), ...alvo,
      ...(valor !== undefined && { custom_amount: valor }), ...(texto("anuncios") && { custom_listings: Number(texto("anuncios")) }),
    }, principal ? "Pedido registrado. Quando o Pix cair, confirme em Assinaturas." : "Pedido feito. Agora é só pagar pelo Pix.");
  }

  return (
    <div className="max-w-4xl space-y-12 text-lg">
      {recado && <Aviso tipo={recado.tipo}>{recado.texto}</Aviso>}

      <section>
        <h2 className="text-3xl font-bold">{atual ? `Plano ${atual.plans?.name ?? ""}` : principal ? "Sem plano em dia" : "Coloque sua hospedagem no ar"}</h2>
        {atual ? (
          <>
            <dl className="mt-5 grid gap-x-10 gap-y-4 border-y border-tinta/20 py-5 sm:grid-cols-3">
              {[["Situação", nomes[momento(atual)]], ["Período", nomesDosPeriodos[atual.period]], [atual.expiration_date < hoje() ? "Venceu em" : "Vale até", mostrarData(atual.expiration_date)]].map(([nome, valor]) => (
                <div key={nome}><dt>{nome}</dt><dd className="text-xl font-bold first-letter:uppercase">{valor}</dd></div>
              ))}
            </dl>
            {momento(atual) === "tolerancia" && !proxima && <div className="mt-5"><Aviso tipo="erro">O plano venceu. O anúncio fica no ar até {mostrarData(somarDias(atual.expiration_date, 5))}. Renove para ele continuar.</Aviso></div>}
            {momento(atual) === "vencendo" && !proxima && !pedido && <div className="mt-5"><Aviso tipo="ok">Renove agora e os dias que faltam continuam valendo: o novo período começa quando este terminar.</Aviso></div>}
          </>
        ) : <p className="mt-3 max-w-2xl">{principal ? "Os anúncios deste anunciante só aparecem no site com um plano em dia." : "Escolha um plano para o seu anúncio aparecer na busca e receber contatos direto no seu WhatsApp. Sem comissão sobre as reservas."}</p>}
        {proxima && <p className="mt-5">Próximo período já pago: <strong>{proxima.plans?.name}</strong>, {nomesDosPeriodos[proxima.period]}, de {mostrarData(proxima.start_date)} a {mostrarData(proxima.expiration_date)}.</p>}
      </section>

      {temGratis && planoGratis && (
        <section className="rounded-3xl bg-sol p-6 sm:p-9">
          <h2 className="text-3xl font-bold sm:text-4xl">{d.ajustes.trial_days} dias grátis no {planoGratis.name}</h2>
          <p className="mt-3">{d.vagas === 1 ? "Resta 1 vaga" : `Restam ${d.vagas} vagas`} de {d.ajustes.trial_slots}. Não há cobrança automática no fim: você decide se quer continuar.</p>
          <button type="button" disabled={ocupado} onClick={() => fazer("start_trial", alvo, "Período grátis ativado.")} className={`${botaoEscuro} mt-5 w-full disabled:opacity-60 sm:w-auto`}>{principal ? "Ativar o período grátis" : "Quero meus dias grátis"}</button>
        </section>
      )}

      {pedido && !trocar && <Pagar key={`${pedido.id}${pedido.subscription_payments[0]?.amount}`} a={pedido} ajustes={d.ajustes} principal={principal} ocupado={ocupado} aoTrocar={() => setTrocar(true)} aoDesistir={() => window.confirm("Cancelar este pedido?") && void fazer("cancel_subscription", { subscription: pedido.id }, "Pedido cancelado.")} />}

      {(!pedido || trocar) && d.planos.length > 0 && (
        <section>
          <h2 className="text-3xl font-bold">{atual ? "Renovar ou mudar de plano" : "Escolha o seu plano"}</h2>
          <form method="post" onSubmit={pedir} className="mt-5 space-y-8">
            <Escolha planos={d.planos} inicial={pedido ?? atual} />
            {principal && (
              <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
                <Campo rotulo="Valor combinado (opcional)" name="valor" inputMode="decimal" ajuda="Vazio: vale o preço do plano." />
                <Campo rotulo="Anúncios no pacote (opcional)" name="anuncios" type="number" min={1} max={100} ajuda="Para quem tem vários imóveis." />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-5">
              <Enviar enviando={ocupado}>{principal ? "Registrar pedido" : "Continuar para o Pix"}</Enviar>
              {trocar && <button type="button" onClick={() => setTrocar(false)} className={linkTexto}>Voltar ao pedido</button>}
            </div>
          </form>
        </section>
      )}

      {historico.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold">Histórico</h2>
          <ul className="mt-3 divide-y divide-tinta/15 border-y border-tinta/15">
            {historico.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-x-6 py-3">
                <span><strong>{a.plans?.name ?? "Plano"}</strong>, {nomesDosPeriodos[a.period]}{a.payment_status !== "pending" && `, de ${mostrarData(a.start_date)} a ${mostrarData(a.expiration_date)}`}</span>
                <span>{a.payment_status === "pending" ? "Pedido cancelado" : a.payment_status === "refunded" ? "Valor devolvido" : nomes[momento(a)]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Escolha({ planos, inicial }: { planos: Plano[]; inicial: Assinatura | null }) {
  const [i, setI] = useState(() => Math.max(0, periodos.findIndex((p) => codigos[p.campo] === (inicial && inicial.period !== "trial" ? inicial.period : "annual"))));
  const periodo = periodos[i];
  return (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">Período de pagamento</legend>
        <div className="flex max-w-md rounded-2xl bg-mar-claro p-1.5">
          {periodos.map((x, n) => (
            <label key={x.campo} className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl px-2 text-center font-semibold has-checked:bg-tinta has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-mar">
              <input type="radio" name="periodo" value={codigos[x.campo]} className="sr-only" checked={n === i} onChange={() => setI(n)} />{x.nome}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Plano</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {planos.map((p, n) => {
            const preco = Number(p[periodo.campo]);
            return (
              <label key={p.id} className="flex cursor-pointer flex-col rounded-3xl border-2 border-tinta/20 p-6 has-checked:border-tinta has-checked:bg-areia has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-mar">
                <span className="flex items-center gap-3 text-2xl font-bold"><input type="radio" name="plano" value={p.id} defaultChecked={inicial?.plans ? inicial.plans.name === p.name : n === planos.length - 1} className="size-5 accent-tinta" />{p.name}</span>
                <span className="mt-3 text-3xl font-bold tabular-nums">{reais(preco)}</span>
                <span>{periodo.porExtenso}, {reais(preco / periodo.meses)} por mês</span>
                <span className="mt-4 space-y-2">
                  {p.benefits.map((b) => <span key={b} className="flex gap-3"><Certo className="mt-0.5 size-6 shrink-0" /><span className="min-w-0">{b}</span></span>)}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </>
  );
}

function Pagar({ a, ajustes, principal, ocupado, aoTrocar, aoDesistir }: { a: Assinatura; ajustes: Ajustes; principal: boolean; ocupado: boolean; aoTrocar: () => void; aoDesistir: () => void }) {
  const [copiado, setCopiado] = useState<"" | "sim" | "nao">("");
  const valor = Number(a.subscription_payments.find((p) => p.status === "pending")?.amount ?? 0);
  const resumo = `${a.plans?.name ?? "Plano"}, ${nomesDosPeriodos[a.period]}, ${reais(valor)}`;
  const codigo = ajustes.pix_key && ajustes.pix_holder ? pixCopiaECola({ chave: ajustes.pix_key, nome: ajustes.pix_holder, valor, codigo: a.id }) : null;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo!);
      setCopiado("sim");
    } catch {
      setCopiado("nao");
    }
  }

  return (
    <section className="rounded-3xl bg-areia p-6 sm:p-9">
      <h2 className="text-3xl font-bold">{principal ? "Aguardando pagamento" : "Falta só o Pix"}</h2>
      <p className="mt-3 text-xl font-semibold">{resumo}</p>
      {codigo ? (
        <>
          <ol className="mt-5 list-decimal space-y-2 pl-6">
            <li>Copie o código e escolha “Pix copia e cola” no aplicativo do banco.</li>
            <li>Confira o nome <strong>{ajustes.pix_holder}</strong> e o valor de <strong>{reais(valor)}</strong> antes de confirmar.</li>
            <li>Envie o comprovante pelo WhatsApp. Conferimos o pagamento e ativamos o plano.</li>
          </ol>
          <label className="mt-5 block font-semibold">Código Pix
            <textarea readOnly rows={3} value={codigo} onFocus={(e) => e.currentTarget.select()} className="mt-1.5 block w-full rounded-lg border border-tinta/40 bg-white p-3 text-base font-normal break-all" />
          </label>
          <p className="mt-2 text-base break-words">Ou use a chave: <strong>{ajustes.pix_key}</strong></p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={copiar} className={botaoSol}>Copiar código Pix</button>
            {!principal && <a className={botaoLinha} target="_blank" rel="noopener" href={linkWhatsApp(`Olá! Paguei o meu plano no Aluga Porto: ${resumo}. Vou enviar o comprovante.`)}>Enviar comprovante</a>}
          </div>
          <p role="status" className="mt-3 min-h-7">{copiado === "sim" ? "Código copiado." : copiado === "nao" ? "Não deu para copiar. Toque no código para selecionar." : ""}</p>
        </>
      ) : (
        <div className="mt-4 space-y-4">
          <p>{principal ? "Cadastre a chave Pix em Assinaturas para o código aparecer aqui." : "Peça os dados do Pix pelo WhatsApp para concluir."}</p>
          {!principal && <a className={botaoSol} target="_blank" rel="noopener" href={linkWhatsApp(`Olá! Quero pagar o meu plano no Aluga Porto: ${resumo}.`)}>Pedir os dados do Pix</a>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-x-6">
        <button type="button" disabled={ocupado} onClick={aoTrocar} className={`${linkTexto} min-h-11`}>Trocar o plano</button>
        <button type="button" disabled={ocupado} onClick={aoDesistir} className={`${linkTexto} min-h-11`}>Cancelar o pedido</button>
      </div>
    </section>
  );
}

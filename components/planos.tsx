"use client";

import { useEffect, useState } from "react";
import { CAMPOS_PLANO, periodos, reais, type Plano } from "@/lib/planos";
import { linkWhatsApp } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoSol } from "./blocos";
import { Certo } from "./icones";

// Os preços vêm só do banco: um valor antigo nunca aparece no lugar do atual.
export function CartoesDosPlanos() {
  const [planos, setPlanos] = useState<Plano[] | null>(null);
  const [vagas, setVagas] = useState<number | null>(null);
  const [escolhido, setEscolhido] = useState(2);
  const periodo = periodos[escolhido];

  useEffect(() => {
    if (!supabase) return;
    let ativo = true;
    supabase.from("plans").select(CAMPOS_PLANO).eq("status", "published").order("display_order")
      .overrideTypes<Plano[], { merge: false }>()
      .then(({ data }) => { if (ativo) setPlanos(data ?? []); });
    supabase.rpc("trial_slots_left").then(({ data }) => { if (ativo && typeof data === "number") setVagas(data); });
    return () => { ativo = false; };
  }, []);

  if (!planos?.length) {
    return (
      <div className="mt-10 min-h-80 text-lg">
        {planos === null && supabase ? <p role="status">Abrindo os planos…</p>
          : <a className={botaoEscuro} href={linkWhatsApp("Olá! Quero conhecer os planos do Aluga Porto.")}>Pedir os planos no WhatsApp</a>}
      </div>
    );
  }

  return (
    <>
      <fieldset className="mt-10">
        <legend className="mb-2 font-semibold">Período de pagamento</legend>
        <div className="flex max-w-md rounded-2xl bg-white p-1.5">
          {periodos.map((x, i) => (
            <label key={x.campo} className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl px-2 text-center font-semibold has-checked:bg-tinta has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-mar">
              <input type="radio" name="periodo" className="sr-only" checked={i === escolhido} onChange={() => setEscolhido(i)} />
              {x.nome}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-[1fr_1.15fr]">
        {planos.map((p, i) => {
          const principal = i === planos.length - 1 && planos.length > 1;
          const preco = Number(p[periodo.campo]);
          const economia = Number(p.price_quarterly) * (periodo.meses / 3) - preco;
          return (
            <article key={p.id} className={`flex flex-col rounded-3xl p-6 sm:p-9 ${principal ? "bg-tinta text-white" : "bg-white"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-3xl font-bold">{p.name}</h3>
                {principal && <p className="rounded-lg bg-sol px-3 py-1 font-bold text-tinta">Mais visibilidade</p>}
              </div>
              {p.tagline && <p className="mt-2 text-lg">{p.tagline}</p>}
              <div aria-live="polite" className="mt-6">
                <p><strong className="font-titulo text-5xl font-bold tabular-nums sm:text-6xl">{reais(preco)}</strong> <span className="text-lg whitespace-nowrap">{periodo.porExtenso}</span></p>
                <p className="mt-2 text-lg">Equivale a {reais(preco / periodo.meses)} por mês.</p>
                <p className={`mt-1 min-h-7 text-lg font-semibold ${principal ? "text-sol" : "text-mar"}`}>{economia > 0.005 && `Você economiza ${reais(economia)} em relação ao trimestral.`}</p>
              </div>
              {p.offer && vagas !== 0 && <p className="mt-5 rounded-xl bg-sol px-4 py-3 text-lg font-bold text-tinta">{p.offer}</p>}
              <ul className="mt-6 mb-8 space-y-3 text-lg">
                {p.benefits.map((b) => <li key={b} className="flex gap-3"><Certo className="mt-0.5 size-6 shrink-0" /><span className="min-w-0">{b}</span></li>)}
              </ul>
              <a className={`${principal ? botaoSol : botaoEscuro} mt-auto text-lg`} href={linkWhatsApp(`Olá! Quero anunciar no Aluga Porto com o plano ${p.name}, período ${periodo.nome.toLowerCase()}.`)}>Quero o {p.name}</a>
            </article>
          );
        })}
      </div>
      <p className="mt-6 max-w-3xl text-lg">Pagamento por Pix, sem renovação automática. Tem vários imóveis? <a className="font-semibold text-mar underline" href={linkWhatsApp("Olá! Tenho vários imóveis e quero anunciar no Aluga Porto.")}>Peça um pacote pelo WhatsApp</a>.</p>
    </>
  );
}

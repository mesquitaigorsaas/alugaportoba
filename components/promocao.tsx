"use client";

import { useEffect, useState } from "react";
import { CAMPOS_PLANO, reais, type Plano } from "@/lib/planos";
import { linkWhatsApp } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { botaoEscuro } from "./blocos";

/** Usa a oferta escrita no painel. Some quando ela é apagada lá ou quando as vagas acabam. */
export function Promocao() {
  const [plano, setPlano] = useState<Plano | null>(null);
  const [vagas, setVagas] = useState<number | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let ativo = true;
    supabase.from("plans").select(CAMPOS_PLANO).eq("status", "published").not("offer", "is", null).order("display_order").limit(1)
      .overrideTypes<Plano[], { merge: false }>()
      .then(({ data }) => { if (ativo) setPlano(data?.[0] ?? null); });
    supabase.rpc("trial_slots_left").then(({ data }) => { if (ativo && typeof data === "number") setVagas(data); });
    return () => { ativo = false; };
  }, []);

  if (!plano?.offer || vagas === 0) return null;
  const [, chamada, resto] = plano.offer.match(/^(.*?grátis)\s+(.+)$/i) ?? [null, plano.offer, ""];

  return (
    <div className="max-w-xl rounded-3xl bg-sol p-6 text-tinta shadow-xl sm:p-9">
      <h3 className="font-bold">
        <span className="block text-[2.6rem] leading-[0.95] sm:text-7xl lg:text-5xl xl:text-7xl">{chamada}</span>
        {resto && <span className="mt-2 block text-2xl leading-tight sm:text-3xl"> {resto}</span>}
      </h3>
      {vagas !== null && <p className="mt-4 text-xl font-bold">{vagas === 1 ? "Resta só 1 vaga." : `Restam ${vagas} vagas.`}</p>}
      <p className="mt-4 text-lg">Entre agora, receba contatos no seu WhatsApp e só depois decida se quer continuar.</p>
      <ul className="mt-5 space-y-2 text-lg font-medium">
        {[`Plano ${plano.name} completo no período grátis`, "Sem cobrança automática quando ele terminar", `Depois, ${reais(Number(plano.price_annual) / 12)} por mês no plano anual (${reais(Number(plano.price_annual))} à vista)`].map((t) => (
          <li key={t} className="flex gap-3">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mt-1 size-5 shrink-0"><path d="m4 12.5 5 5L20 6.5" /></svg>
            <span className="min-w-0">{t}</span>
          </li>
        ))}
      </ul>
      <a className={`${botaoEscuro} mt-6 w-full text-lg`} href={linkWhatsApp(`Olá! Quero garantir minha vaga na promoção do Aluga Porto: ${plano.offer}.`)}>Garantir minha vaga</a>
    </div>
  );
}

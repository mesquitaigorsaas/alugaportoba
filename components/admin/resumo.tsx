"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Numeros } from "@/lib/admin";
import { supabase } from "@/lib/supabase";
import { CopiaDeSeguranca } from "./copia";
import { AindaFechado, Aviso, linkTexto, SoEquipe, useAcesso } from "../conta/comum";

function Tabela({ titulo, linhas }: { titulo: string; linhas: Numeros["by_destination"] }) {
  return (
    <table className="w-full text-left">
      <caption className="mb-3 text-left font-titulo text-2xl font-bold">{titulo}</caption>
      <thead><tr className="border-b border-tinta/40"><th scope="col" className="py-2 font-semibold">Nome</th><th scope="col" className="py-2 text-right font-semibold">No ar</th><th scope="col" className="py-2 pl-4 text-right font-semibold">Total</th></tr></thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.name} className="border-b border-tinta/15"><th scope="row" className="py-2 font-normal">{l.name}</th><td className="py-2 text-right tabular-nums">{l.published}</td><td className="py-2 pl-4 text-right tabular-nums">{l.total}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export function Resumo() {
  const acesso = useAcesso();
  const pode = acesso.equipe || acesso.editor;
  const [n, setN] = useState<Numeros | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!supabase || !pode) return;
    let ativo = true;
    supabase.rpc("admin_summary").then(({ data, error }) => {
      if (!ativo) return;
      setN(data as Numeros | null);
      setFalhou(Boolean(error));
    });
    return () => { ativo = false; };
  }, [pode]);

  if (!supabase) return <AindaFechado />;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (!acesso.carregando && !pode) return <SoEquipe />;
  if (!n) return <p role="status" className="text-lg">Abrindo…</p>;

  const esperando = n.listings.pending ?? 0;
  const tarefas = [
    { quantos: esperando, um: "anúncio para aprovar", varios: "anúncios para aprovar", href: "/admin/anuncios" },
    { quantos: n.payments_pending, um: "pagamento para confirmar", varios: "pagamentos para confirmar", href: "/admin/assinaturas" },
    { quantos: n.subscriptions_ending, um: "assinatura vence em até 7 dias", varios: "assinaturas vencem em até 7 dias", href: "/admin/assinaturas" },
    { quantos: n.reports_open, um: "denúncia em aberto", varios: "denúncias em aberto", href: "/admin/anuncios#denuncias" },
    { quantos: n.reviews_pending, um: "avaliação para conferir", varios: "avaliações para conferir", href: "/admin/avaliacoes" },
    { quantos: n.guide_drafts, um: "ficha do guia em rascunho", varios: "fichas do guia em rascunho", href: "/admin/guia" },
  ].filter((t) => t.quantos > 0);
  const total = Object.values(n.listings).reduce((soma, x) => soma + x, 0);
  const numeros: [string, number][] = [
    ["Anúncios no total", total],
    ["Anúncios no ar", n.listings.published ?? 0],
    ["Anúncios aguardando aprovação", esperando],
    ["Anúncios em rascunho", n.listings.draft ?? 0],
    ["Anúncios suspensos", n.listings.suspended ?? 0],
    ["Anúncios arquivados", n.listings.archived ?? 0],
    ["Anunciantes no total", n.advertisers],
    ["Anunciantes ativos", n.advertisers_active],
    ["Aberturas de anúncios em 30 dias", n.views_30d],
    ["Cliques no WhatsApp em 30 dias", n.clicks_30d],
    ["Assinaturas ativas", n.subscriptions_active],
    ["Assinaturas vencidas", n.subscriptions_expired],
  ];

  return (
    <div className="space-y-14 text-lg">
      <section className="max-w-2xl">
        <h2 className="text-2xl font-bold">O que precisa de você</h2>
        {tarefas.length === 0 ? <p className="mt-3">Nada pendente.</p> : (
          <ul className="mt-3 divide-y divide-tinta/15 border-y border-tinta/15">
            {tarefas.map((t) => (
              <li key={t.varios}><Link href={t.href} className={`${linkTexto} flex min-h-13 items-center`}>{t.quantos} {t.quantos === 1 ? t.um : t.varios}</Link></li>
            ))}
          </ul>
        )}
      </section>
      {acesso.equipe && (
        <>
          <section>
            <h2 className="text-2xl font-bold">Números</h2>
            <dl className="mt-3 grid gap-x-12 sm:grid-cols-2">
              {numeros.map(([nome, valor]) => (
                <div key={nome} className="flex items-baseline justify-between gap-4 border-b border-tinta/15 py-2.5"><dt>{nome}</dt><dd className="font-semibold tabular-nums">{valor.toLocaleString("pt-BR")}</dd></div>
              ))}
            </dl>
          </section>
          <div className="grid gap-12 lg:grid-cols-2">
            <Tabela titulo="Anúncios por destino" linhas={n.by_destination} />
            <Tabela titulo="Anúncios por tipo" linhas={n.by_category} />
          </div>
        </>
      )}
      {acesso.principal && <CopiaDeSeguranca />}
    </div>
  );
}

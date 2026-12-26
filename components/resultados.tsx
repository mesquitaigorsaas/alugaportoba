"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { botaoEscuro, botaoLinha } from "@/components/blocos";
import { Busca } from "@/components/busca";
import { categorias, destinos, linkWhatsApp } from "@/lib/site";

export function Resultados() {
  const filtros = useSearchParams();
  const destino = destinos.find((d) => d.slug === filtros.get("destino"));
  const tipo = categorias.find((c) => c.slug === filtros.get("tipo"));
  const busca = [tipo?.nome.toLowerCase() ?? "hospedagens", destino && `em ${destino.nome}`].filter(Boolean).join(" ");
  const filtrado = Boolean(destino || tipo);

  // Os anúncios reais entram na Etapa 4, vindos do banco de dados.
  return (
    <>
      <Busca key={filtros.toString()} destino={destino?.slug} tipo={tipo?.slug} />
      <div aria-live="polite" className="mt-10 max-w-2xl">
        <h2 className="text-2xl font-semibold">Nenhum resultado para {busca}</h2>
        <p className="mt-3 text-lg">
          Ainda não há anúncios publicados no novo site. Se quiser ajuda para encontrar um lugar, fale com a gente pelo WhatsApp.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className={botaoEscuro} href={linkWhatsApp(`Olá! Vim pelo site Aluga Porto e procuro ${busca}.`)}>Pedir ajuda no WhatsApp</a>
          {filtrado && <Link className={botaoLinha} href="/hospedagens">Limpar filtros</Link>}
        </div>
      </div>
    </>
  );
}

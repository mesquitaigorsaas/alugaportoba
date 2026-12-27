"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { fotosDaFicha, guia, linkDaFicha, type Ficha, type Tipo } from "@/lib/guia";
import { destinos } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { Aviso } from "../conta/comum";

const seletor = "mt-1 block h-13 w-full rounded-xl border border-tinta/40 bg-white px-3 text-base font-normal";

function useFichas(tipo: Tipo, destino?: string) {
  const [resposta, setResposta] = useState<{ lista: Ficha[]; falhou: boolean } | null>(null);
  useEffect(() => {
    let ativo = true;
    async function abrir() {
      if (!supabase) return { lista: [], falhou: true };
      const { data, error } = await supabase.from(guia[tipo].tabela).select(guia[tipo].campos)
        .match({ status: "published", ...(destino && { "destinations.slug": destino }) })
        .order("display_order").order("name").overrideTypes<Ficha[], { merge: false }>();
      return { lista: data ?? [], falhou: Boolean(error) };
    }
    void abrir().then((r) => { if (ativo) setResposta(r); });
    return () => { ativo = false; };
  }, [tipo, destino]);
  return resposta;
}

function Cartoes({ tipo, lista }: { tipo: Tipo; lista: Ficha[] }) {
  // Foto grande só quando todos têm: assim, ninguém fica com um vazio no cartão.
  const grande = lista.every((f) => fotosDaFicha(tipo, f).length > 0);
  return (
    <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {lista.map((f) => {
        const foto = fotosDaFicha(tipo, f)[0];
        return (
          <li key={f.id}>
            <Link href={linkDaFicha(tipo, f)} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-tinta/15 bg-white transition-colors hover:border-mar">
              {foto && grande && (
                <div className="relative aspect-video overflow-hidden bg-mar-claro">
                  <Image src={foto.src} alt={foto.alt} fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                {f.tourism_categories && <p className="text-base">{f.tourism_categories.name}</p>}
                <div className="flex items-start justify-between gap-4">
                  <h3 className="min-w-0 text-2xl leading-tight font-bold break-words">{f.name}</h3>
                  {foto && !grande && <Image src={foto.src} alt="" width={88} height={88} className="size-22 shrink-0 rounded-2xl object-cover" />}
                </div>
                <p className="mt-2 break-words">{f.description}</p>
                <span className="mt-auto pt-4 font-semibold text-mar group-hover:underline">Ver detalhes<span className="sr-only"> de {f.name}</span></span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const estado = (r: { falhou: boolean } | null) => !r
  ? <p role="status" className="mt-4 text-lg">Abrindo o guia…</p>
  : r.falhou && <div className="mt-4"><Aviso tipo="erro">Não conseguimos abrir o guia agora. Confira sua internet e recarregue a página.</Aviso></div>;

/** Guia completo, com filtros que ficam no endereço da página. */
export function GuiaCompleto({ tipo }: { tipo: Tipo }) {
  const router = useRouter();
  const filtros = useSearchParams();
  const resposta = useFichas(tipo);
  const lista = resposta?.lista ?? [];
  const temas = [...new Map(lista.flatMap((f) => f.tourism_categories ? [[f.tourism_categories.slug, f.tourism_categories.name] as const] : []))];
  const destino = destinos.find((d) => d.slug === filtros.get("destino"))?.slug ?? "";
  const tema = temas.find(([slug]) => slug === filtros.get("tema"))?.[0] ?? "";
  const vistas = lista.filter((f) => (!destino || f.destinations.slug === destino) && (!tema || f.tourism_categories?.slug === tema));

  function filtrar(nome: string, valor: string) {
    const novos = new URLSearchParams(filtros);
    if (valor) novos.set(nome, valor); else novos.delete(nome);
    router.replace(`${guia[tipo].base}${novos.size ? `?${novos}` : ""}`, { scroll: false });
  }

  return (
    <>
      <div className="grid gap-4 rounded-3xl bg-areia p-5 sm:grid-cols-2 sm:p-6">
        <label className="font-semibold">Destino
          <select value={destino} onChange={(e) => filtrar("destino", e.target.value)} className={seletor}>
            <option value="">Todos os destinos</option>
            {destinos.map((d) => <option key={d.slug} value={d.slug}>{d.nome}</option>)}
          </select>
        </label>
        {tipo === "atracoes" && (
          <label className="font-semibold">Tema
            <select value={tema} onChange={(e) => filtrar("tema", e.target.value)} className={seletor}>
              <option value="">Todos os temas</option>
              {temas.map(([slug, nome]) => <option key={slug} value={slug}>{nome}</option>)}
            </select>
          </label>
        )}
      </div>
      {estado(resposta)}
      {resposta && !resposta.falhou && vistas.length === 0 && <p className="mt-8 text-lg">Ainda não há sugestões com esses filtros. Escolha outro destino ou tema.</p>}
      {destinos.map((d) => {
        const daqui = vistas.filter((f) => f.destinations.slug === d.slug);
        return daqui.length > 0 && (
          <section key={d.slug} className="mt-12">
            <h2 className="text-3xl font-bold">{d.nome}</h2>
            <Cartoes tipo={tipo} lista={daqui} />
          </section>
        );
      })}
    </>
  );
}

/** Fichas de um só destino, dentro da página dele. */
export function GuiaDoDestino({ tipo, destino }: { tipo: Tipo; destino: string }) {
  const resposta = useFichas(tipo, destino);
  return (
    <>
      {estado(resposta)}
      {resposta && !resposta.falhou && !resposta.lista.length && <p className="mt-4 text-lg">Ainda não há sugestões publicadas para este destino.</p>}
      {resposta && <Cartoes tipo={tipo} lista={resposta.lista} />}
    </>
  );
}

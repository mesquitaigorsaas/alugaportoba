"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { fotosDaFicha, guia, textos, type Ficha, type Tipo } from "@/lib/guia";
import { linkWhatsApp } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha, botaoSol } from "../blocos";
import { Aviso, linkTexto } from "../conta/comum";
import { Avaliacoes } from "./avaliacoes";

type Pagina = { chave: string; ficha: Ficha | null; falhou: boolean };

export function FichaPeloEndereco({ tipo }: { tipo: Tipo }) {
  return <PaginaDaFicha tipo={tipo} chave={useSearchParams().get("p") ?? ""} />;
}

/** "inicial" vem pronta na página. A consulta ao banco traz o que mudou desde então. */
export function PaginaDaFicha({ tipo, chave, inicial }: { tipo: Tipo; chave: string; inicial?: Ficha }) {
  const [pagina, setPagina] = useState<Pagina | null>(inicial ? { chave, ficha: inicial, falhou: false } : null);
  const g = guia[tipo];

  useEffect(() => {
    let ativo = true;
    async function abrir() {
      const [destino, slug] = chave.split("/");
      if (!supabase || !destino || !slug) return { chave, ficha: null, falhou: !supabase };
      const { data, error } = await supabase.from(guia[tipo].tabela).select(guia[tipo].campos)
        .eq("destinations.slug", destino).eq("slug", slug).maybeSingle<Ficha>();
      return { chave, ficha: data, falhou: Boolean(error) };
    }
    void abrir().then((p) => {
      if (!ativo || (p.falhou && inicial)) return;
      setPagina(p);
      if (p.ficha && !inicial) document.title = `${p.ficha.name}, ${p.ficha.destinations.name} | Aluga Porto`;
    });
    return () => { ativo = false; };
  }, [chave, tipo, inicial]);

  if (pagina?.chave !== chave) return <p role="status" className="text-lg">Abrindo o guia…</p>;
  const f = pagina.ficha;
  if (!f) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold">{pagina.falhou ? "Não conseguimos abrir esta página" : "Página não encontrada no guia"}</h1>
        <p className="mt-4 text-lg">{pagina.falhou ? "Confira sua internet e recarregue a página." : `Veja as outras ${g.varios} do guia.`}</p>
        <Link href={g.base} className={`${botaoEscuro} mt-6`}>Ver o guia</Link>
      </div>
    );
  }

  const fotos = fotosDaFicha(tipo, f);
  const lugar = f.destinations.name;
  return (
    <article className="space-y-10">
      {f.status !== "published" && <Aviso tipo="ok">Rascunho. Os visitantes não veem esta página.</Aviso>}
      <header>
        <p className="text-lg"><Link className={linkTexto} href={`/${f.destinations.slug}`}>{lugar}</Link>{f.tourism_categories && `, ${f.tourism_categories.name}`}</p>
        <h1 className="mt-2 text-4xl leading-[1.05] font-bold break-words sm:text-6xl">{f.name}</h1>
      </header>
      {fotos.length > 0 && (
        <ul className={`grid gap-4 ${fotos.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {fotos.map((x, i) => (
            <li key={i}>
              <figure className={x.emPe ? "max-w-md" : undefined}>
                <div className={`relative overflow-hidden rounded-3xl bg-mar-claro ${x.emPe ? "aspect-4/5" : fotos.length > 1 ? "aspect-4/3" : "aspect-4/3 sm:aspect-21/9"}`}>
                  <picture>
                    {x.celular && <source media="(max-width: 640px)" srcSet={x.celular} />}
                    <Image src={x.src} alt={x.alt} fill loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} sizes={fotos.length > 1 ? "(min-width: 640px) 50vw, 100vw" : "(min-width: 1152px) 72rem, 100vw"} className="object-cover" />
                  </picture>
                </div>
                <figcaption className="mt-2 text-base">Foto: {x.credito}{x.licenca && <>, {x.licencaUrl ? <a className={linkTexto} href={x.licencaUrl}>{x.licenca}</a> : x.licenca}. <Link className={linkTexto} href="/creditos">Créditos das fotos</Link></>}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-8 text-lg">
          {f.description && <p className="text-xl break-words whitespace-pre-line">{f.description}</p>}
          {textos[tipo].map((t) => f[t.campo] && (
            <section key={t.campo}>
              <h2 className="text-2xl font-bold">{t.nome}</h2>
              <p className="mt-2 break-words whitespace-pre-line">{f[t.campo]}</p>
            </section>
          ))}
          <a className={botaoLinha} target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${f.name}, ${lugar}, Bahia`)}`}>Procurar no mapa</a>
          <p className="text-base">
            {f.reviewed_at && `Informações conferidas em ${new Date(f.reviewed_at).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })}. `}
            Acesso, estrutura e horários podem mudar. Confirme antes de ir.{" "}
            <a className={linkTexto} href={linkWhatsApp(`Olá! Vi uma informação para corrigir no guia do Aluga Porto: ${f.name}, ${lugar}.`)}>Avisar sobre um erro</a>
          </p>
        </div>
        <aside className="h-fit rounded-3xl bg-areia p-6">
          <h2 className="text-2xl font-bold">Onde ficar em {lugar}</h2>
          <p className="mt-2 text-lg">Está planejando conhecer {tipo === "praias" ? "esta praia" : "este lugar"}? Confira hospedagens em {lugar}.</p>
          <Link href={`/hospedagens?destino=${f.destinations.slug}`} className={`${botaoSol} mt-5 w-full`}>Ver hospedagens</Link>
          <p className="mt-5"><Link className={linkTexto} href={`${g.base}?destino=${f.destinations.slug}`}>Mais {g.varios} em {lugar}</Link></p>
        </aside>
      </div>
      {f.status === "published" && <Avaliacoes key={f.id} tipo={tipo} lugar={f.id} nome={f.name} />}
    </article>
  );
}

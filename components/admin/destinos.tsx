"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { destinos } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { AindaFechado, Aviso, Enviar, linkTexto, SoEquipe, useAcesso } from "../conta/comum";

type Linha = { id: string; slug: string; description: string | null };

export function Destinos() {
  const acesso = useAcesso();
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!supabase || !acesso.editor) return;
    let ativo = true;
    supabase.from("destinations").select("id, slug, description").then(({ data, error }) => {
      if (!ativo) return;
      setLinhas(data);
      setFalhou(Boolean(error));
    });
    return () => { ativo = false; };
  }, [acesso.editor]);

  if (!supabase) return <AindaFechado />;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (!acesso.carregando && !acesso.editor) return <SoEquipe>Esta página é só para quem cuida do conteúdo do Aluga Porto.</SoEquipe>;
  if (!linhas) return <p role="status" className="text-lg">Abrindo…</p>;

  return (
    <div className="max-w-2xl space-y-12 text-lg">
      <p>Este texto aparece na página inicial e no topo da página de cada destino. Se você apagar tudo e salvar, volta o texto original.</p>
      {destinos.map((d) => {
        const linha = linhas.find((l) => l.slug === d.slug);
        return linha && <Texto key={d.slug} linha={linha} nome={d.nome} padrao={d.resumo} />;
      })}
    </div>
  );
}

function Texto({ linha, nome, padrao }: { linha: Linha; nome: string; padrao: string }) {
  const [recado, setRecado] = useState<"ok" | "erro" | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const texto = String(new FormData(e.currentTarget).get("texto")).trim();
    setRecado(null);
    setEnviando(true);
    const { data, error } = await supabase!.from("destinations").update({ description: texto || null }).eq("id", linha.id).select("id");
    setEnviando(false);
    setRecado(error || data.length !== 1 ? "erro" : "ok");
  }

  return (
    <form method="post" onSubmit={salvar} className="space-y-4">
      <h2 className="text-2xl font-bold">{nome}</h2>
      <label className="block font-semibold">Texto de {nome}
        <textarea name="texto" rows={3} maxLength={300} defaultValue={linha.description ?? padrao} className="mt-1.5 block w-full rounded-lg border border-tinta/40 bg-white p-3 font-normal" />
      </label>
      {recado && <Aviso tipo={recado}>{recado === "ok" ? "Texto salvo. Já aparece no site." : "Não conseguimos salvar. Tente de novo."}</Aviso>}
      <div className="flex flex-wrap items-center gap-5">
        <Enviar enviando={enviando}>Salvar</Enviar>
        <Link href={`/${linha.slug}`} target="_blank" className={linkTexto}>Ver a página<span className="sr-only"> de {nome}</span></Link>
      </div>
    </form>
  );
}

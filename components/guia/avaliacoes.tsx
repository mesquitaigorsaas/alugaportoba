"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { guia, type Tipo } from "@/lib/guia";
import { supabase } from "@/lib/supabase";
import { botaoLinha } from "../blocos";
import { Aviso, Campo, Enviar, linkTexto } from "../conta/comum";

type Avaliacao = { id: string; rating: number; author_name: string; comment: string; created_at: string };

const LIMITE = 200;
const NOTAS = [1, 2, 3, 4, 5];

export function Estrelas({ nota }: { nota: number }) {
  return (
    <span role="img" aria-label={`Nota ${nota} de 5`} className="text-xl tracking-wide text-mar">
      {NOTAS.map((n) => (n <= nota ? "★" : "☆")).join("")}
    </span>
  );
}

export function Avaliacoes({ tipo, lugar, nome }: { tipo: Tipo; lugar: string; nome: string }) {
  const [lista, setLista] = useState<Avaliacao[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [todas, setTodas] = useState(false);

  useEffect(() => {
    let ativo = true;
    supabase!.from("reviews").select("id, rating, author_name, comment, created_at")
      .eq(guia[tipo].vinculo, lugar).eq("status", "published")
      .order("created_at", { ascending: false }).limit(LIMITE).overrideTypes<Avaliacao[], { merge: false }>()
      .then(({ data, error }) => {
        if (!ativo) return;
        setLista(data);
        setFalhou(Boolean(error));
      });
    return () => { ativo = false; };
  }, [tipo, lugar]);

  const total = lista?.length ?? 0;
  const media = total ? lista!.reduce((soma, a) => soma + a.rating, 0) / total : 0;

  return (
    <section className="border-t border-tinta/20 pt-10 text-lg">
      <h2 className="text-3xl font-bold">Avaliações de quem foi</h2>
      {falhou && <div className="mt-4"><Aviso tipo="erro">Não conseguimos abrir as avaliações agora.</Aviso></div>}
      {lista && total === 0 && <p className="mt-3">Ainda não há avaliações. Já conhece? Conte como foi.</p>}
      {total > 0 && (
        <p className="mt-3">
          <strong>Nota média {media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} de 5</strong>, em {total === 1 ? "1 avaliação" : total === LIMITE ? `${total} avaliações mais recentes` : `${total} avaliações`}.
        </p>
      )}
      <ul className="mt-6 grid gap-5 lg:grid-cols-2">
        {lista?.slice(0, todas ? undefined : 4).map((a) => (
          <li key={a.id} className="rounded-3xl border border-tinta/15 p-5">
            <Estrelas nota={a.rating} />
            <p className="mt-2 break-words whitespace-pre-line">{a.comment}</p>
            <p className="mt-3 text-base break-words"><strong>{a.author_name}</strong>, {new Date(a.created_at).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</p>
          </li>
        ))}
      </ul>
      {total > 4 && !todas && <button type="button" onClick={() => setTodas(true)} className={`${botaoLinha} mt-5`}>Ver todas as avaliações</button>}
      <Formulario tipo={tipo} lugar={lugar} nome={nome} />
    </section>
  );
}

function Formulario({ tipo, lugar, nome }: { tipo: Tipo; lugar: string; nome: string }) {
  const [estado, setEstado] = useState<"" | "enviando" | "enviada" | "erro" | "muitas">("");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setEstado("enviando");
    const { error } = await supabase!.rpc("submit_review", {
      place_type: tipo === "praias" ? "beach" : "attraction",
      place: lugar,
      stars: Number(dados.get("nota")),
      author: String(dados.get("nome")).trim(),
      message: String(dados.get("comentario")).trim(),
    });
    setEstado(!error ? "enviada" : error.code === "54000" ? "muitas" : "erro");
  }

  if (estado === "enviada") return <div className="mt-8 max-w-2xl"><Aviso tipo="ok">Avaliação enviada. Ela aparece aqui depois que a equipe do Aluga Porto conferir.</Aviso></div>;

  return (
    <details className="mt-8 max-w-2xl">
      <summary className="min-h-11 cursor-pointer font-semibold underline">Avaliar {nome}</summary>
      <form method="post" onSubmit={enviar} className="mt-4 space-y-5">
        <fieldset>
          <legend className="font-semibold">Sua nota, de 1 (ruim) a 5 (ótimo)</legend>
          <div className="mt-2 flex gap-2">
            {NOTAS.map((n) => (
              <label key={n} className="grid size-12 cursor-pointer place-items-center rounded-lg border border-tinta/40 bg-white font-bold has-checked:border-sol has-checked:bg-sol has-focus-visible:outline-3 has-focus-visible:outline-mar">
                <input type="radio" name="nota" value={n} required className="sr-only" />{n}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block font-semibold">Como foi?
          <textarea name="comentario" required minLength={10} maxLength={1000} rows={4} className="mt-1.5 block w-full rounded-lg border border-tinta/40 bg-white p-3 font-normal" />
        </label>
        <Campo rotulo="Seu nome" name="nome" required minLength={2} maxLength={60} autoComplete="given-name" ajuda="Aparece junto da avaliação. Pode ser só o primeiro nome." />
        <p className="text-base">Ao enviar, você concorda que seu nome, sua nota e seu comentário apareçam no site. Veja a <Link className={linkTexto} href="/privacidade">política de privacidade</Link>.</p>
        {estado === "erro" && <Aviso tipo="erro">Não conseguimos enviar. Confira os campos e tente de novo.</Aviso>}
        {estado === "muitas" && <Aviso tipo="erro">Recebemos muitas avaliações agora há pouco. Tente de novo mais tarde.</Aviso>}
        <Enviar enviando={estado === "enviando"}>Enviar avaliação</Enviar>
      </form>
    </details>
  );
}

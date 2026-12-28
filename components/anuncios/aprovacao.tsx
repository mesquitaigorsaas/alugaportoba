"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { linkDoAnuncio, motivosDenuncia, situacoes, type Situacao } from "@/lib/anuncios";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha } from "../blocos";
import { AindaFechado, Aviso, linkTexto, SoEquipe, useAcesso } from "../conta/comum";

type Linha = {
  id: string; title: string; slug: string; status: Situacao; review_note: string | null; updated_at: string;
  destinations: { name: string; slug: string };
  featured: boolean;
  advertisers: { id: string; business_name: string } | null;
};
type Queixa = {
  id: string; reason: string; description: string | null; user_contact: string | null; created_at: string;
  accommodations: { title: string; slug: string; destinations: { slug: string } } | null;
};

const semPublicar: Record<string, string> = {
  "plan required": "o anunciante não tem plano em dia. Veja o plano na página dele.",
  "listing limit reached": "o anunciante já usa todos os anúncios do plano.",
  "image limit exceeded": "há mais fotos do que o plano permite. Peça para tirar algumas.",
};
const LIMITE = 100;
const dia = (data: string) => new Date(data).toLocaleDateString("pt-BR");

export function Aprovacao() {
  const acesso = useAcesso();
  const [situacao, setSituacao] = useState<Situacao>("pending");
  const [titulo, setTitulo] = useState("");
  const [anuncios, setAnuncios] = useState<Linha[] | null>(null);
  const [queixas, setQueixas] = useState<Queixa[]>([]);
  const [falhou, setFalhou] = useState(false);
  const [recado, setRecado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const abrir = useCallback(async () => {
    if (!supabase || !acesso.equipe) return;
    const [a, q] = await Promise.all([
      supabase.from("accommodations")
        .select("id, title, slug, status, review_note, updated_at, featured, destinations(name, slug), advertisers(id, business_name)")
        .eq("status", situacao).ilike("title", `%${titulo.replace(/[\\%_]/g, "\\$&")}%`).order("updated_at").limit(LIMITE).overrideTypes<Linha[], { merge: false }>(),
      supabase.from("reports")
        .select("id, reason, description, user_contact, created_at, accommodations(title, slug, destinations(slug))")
        .neq("status", "closed").order("created_at").limit(LIMITE).overrideTypes<Queixa[], { merge: false }>(),
    ]);
    setFalhou(Boolean(a.error || q.error));
    setAnuncios(a.data);
    setQueixas(q.data ?? []);
  }, [acesso.equipe, situacao, titulo]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  if (!supabase) return <AindaFechado />;
  const banco = supabase;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (acesso.carregando) return <p role="status" className="text-lg">Abrindo…</p>;
  if (!acesso.equipe) return <SoEquipe />;

  async function decidir(a: Linha, mudanca: { status?: Situacao; featured?: boolean; review_note?: string }, certo: string) {
    setOcupado(true);
    // A data garante que o anúncio não mudou desde que esta lista foi aberta.
    const { data, error } = await banco.from("accommodations")
      .update(mudanca)
      .eq("id", a.id).eq("updated_at", a.updated_at).select("id");
    await abrir();
    setOcupado(false);
    if (error) setRecado({ tipo: "erro", texto: semPublicar[error.message] ? `“${a.title}” não foi publicado: ${semPublicar[error.message]}` : "Não conseguimos salvar. Tente de novo." });
    else if (data.length !== 1) setRecado({ tipo: "erro", texto: `“${a.title}” mudou depois que você abriu a lista. Confira de novo antes de decidir.` });
    else setRecado({ tipo: "ok", texto: `“${a.title}”: ${certo}` });
  }

  function comRecado(e: React.FormEvent<HTMLFormElement>, a: Linha) {
    e.preventDefault();
    const nota = String(new FormData(e.currentTarget).get("nota")).trim();
    const suspender = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "suspender";
    if (nota) void decidir(a, { status: suspender ? "suspended" : "draft", review_note: nota }, suspender ? "suspenso." : "devolvido ao anunciante.");
  }

  // Só anúncio arquivado, para ninguém apagar por engano algo que está no ar.
  async function excluir(a: Linha) {
    if (!window.confirm(`Excluir “${a.title}” e todas as fotos dele? Não dá para desfazer.`)) return;
    setOcupado(true);
    const pasta = banco.storage.from("anuncios");
    const { data: arquivos, error: naLista } = await pasta.list(a.id);
    const semFotos = !naLista && (arquivos.length === 0 || !(await pasta.remove(arquivos.map((f) => `${a.id}/${f.name}`))).error);
    const apagado = semFotos && (await banco.from("accommodations").delete().eq("id", a.id).eq("status", "archived").select("id")).data?.length === 1;
    await abrir();
    setOcupado(false);
    setRecado(apagado ? { tipo: "ok", texto: `“${a.title}” foi excluído.` } : { tipo: "erro", texto: "Não conseguimos excluir. Tente de novo." });
  }

  async function encerrar(q: Queixa) {
    setOcupado(true);
    const { data, error } = await banco.from("reports").update({ status: "closed" }).eq("id", q.id).select("id");
    await abrir();
    setOcupado(false);
    setRecado(error || data.length !== 1 ? { tipo: "erro", texto: "Não conseguimos encerrar a denúncia." } : { tipo: "ok", texto: "Denúncia encerrada." });
  }

  return (
    <div className="max-w-4xl space-y-14 text-lg">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <form onSubmit={(e) => { e.preventDefault(); setAnuncios(null); setTitulo(String(new FormData(e.currentTarget).get("titulo")).trim()); }} className="flex flex-wrap items-end gap-3">
            <label className="font-semibold">Nome da hospedagem
              <input type="search" name="titulo" className="mt-1 block min-h-12 w-full rounded-lg border border-tinta/40 bg-white px-4 font-normal" />
            </label>
            <button type="submit" className={botaoLinha}>Procurar</button>
          </form>
          <label className="font-semibold">Situação
            <select value={situacao} onChange={(e) => { setAnuncios(null); setRecado(null); setSituacao(e.target.value as Situacao); }} className="mt-1 block min-h-12 rounded-lg border border-tinta/40 bg-white px-4">
              {(["pending", "published", "suspended", "draft", "archived"] as const).map((s) => <option key={s} value={s}>{situacoes[s]}</option>)}
            </select>
          </label>
        </div>
        {recado && <div className="mt-5"><Aviso tipo={recado.tipo}>{recado.texto}</Aviso></div>}
        {!anuncios && <p role="status" className="mt-5">Abrindo…</p>}
        {anuncios?.length === 0 && <p className="mt-5">Nenhum anúncio nesta situação.</p>}
        {anuncios?.length === LIMITE && <p className="mt-5">Mostrando os {LIMITE} mais antigos.</p>}
        <ul className="mt-5 space-y-5">
          {anuncios?.map((a) => (
            <li key={a.id} className="rounded-2xl border border-tinta/20 p-5">
              <h3 className="text-xl font-semibold break-words">{a.title}</h3>
              <p className="break-words">{a.destinations.name}. Anunciante: {a.advertisers && <Link className={linkTexto} href={`/admin/anunciantes?id=${a.advertisers.id}`}>{a.advertisers.business_name}</Link>}. Atualizado em {dia(a.updated_at)}.{a.featured && " Em destaque."}</p>
              {a.review_note && <p className="mt-1 break-words"><strong>Recado:</strong> {a.review_note}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                {(a.status === "pending" || a.status === "suspended") && (
                  <button type="button" disabled={ocupado} onClick={() => decidir(a, { status: "published" }, "publicado.")} className={botaoEscuro}>{a.status === "pending" ? "Aprovar e publicar" : "Voltar a publicar"}</button>
                )}
                <Link href={linkDoAnuncio(a)} target="_blank" className={linkTexto}>Conferir a página<span className="sr-only"> de {a.title}</span></Link>
                <Link href={`/conta/anuncio?id=${a.id}`} className={linkTexto}>Editar<span className="sr-only"> {a.title}</span></Link>
                {a.status === "published" && (
                  <button type="button" disabled={ocupado} onClick={() => decidir(a, { featured: !a.featured }, a.featured ? "saiu dos destaques." : "está nos destaques da página inicial.")} className={linkTexto}>{a.featured ? "Tirar dos destaques" : "Destacar"}<span className="sr-only"> {a.title}</span></button>
                )}
                {a.status === "archived"
                  ? <button type="button" disabled={ocupado} onClick={() => excluir(a)} className="font-semibold text-red-700 underline">Excluir<span className="sr-only"> {a.title}</span></button>
                  : <button type="button" disabled={ocupado} onClick={() => window.confirm(`Arquivar “${a.title}”? Ele sai do site e fica guardado.`) && decidir(a, { status: "archived", featured: false }, "arquivado.")} className={linkTexto}>Arquivar<span className="sr-only"> {a.title}</span></button>}
              </div>
              {(a.status === "pending" || a.status === "published") && (
                <details className="mt-4">
                  <summary className="min-h-11 cursor-pointer font-semibold underline">{a.status === "pending" ? "Devolver ou suspender" : "Tirar do ar"}</summary>
                  <form onSubmit={(e) => comRecado(e, a)} className="mt-2 space-y-3">
                    <label className="block font-semibold">Recado para o anunciante
                      <textarea name="nota" required maxLength={1000} rows={3} className="mt-1 block w-full rounded-lg border border-tinta/40 bg-white p-3 font-normal" />
                    </label>
                    <div className="flex flex-wrap gap-3">
                      <button type="submit" value="devolver" disabled={ocupado} className={botaoLinha}>Devolver para correção</button>
                      <button type="submit" value="suspender" disabled={ocupado} className={botaoLinha}>Suspender</button>
                    </div>
                  </form>
                </details>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section id="denuncias">
        <h2 className="text-3xl font-bold">Denúncias em aberto</h2>
        {queixas.length === 0 && <p className="mt-5">Nenhuma denúncia em aberto.</p>}
        <ul className="mt-5 space-y-5">
          {queixas.map((q) => (
            <li key={q.id} className="rounded-2xl border border-tinta/20 p-5">
              <h3 className="text-xl font-semibold">{motivosDenuncia[q.reason] ?? q.reason}</h3>
              <p>{dia(q.created_at)}. {q.accommodations ? <Link className={linkTexto} href={linkDoAnuncio(q.accommodations)}>{q.accommodations.title}</Link> : "Anúncio excluído"}</p>
              <p className="mt-2 break-words whitespace-pre-line">{q.description}</p>
              {q.user_contact && <p className="mt-2 break-words">Contato: {q.user_contact}</p>}
              <button type="button" disabled={ocupado} onClick={() => encerrar(q)} className={`${botaoLinha} mt-4`}>Encerrar denúncia</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

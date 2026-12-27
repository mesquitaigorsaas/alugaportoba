"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { linkDaFicha } from "@/lib/guia";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha } from "../blocos";
import { AindaFechado, Aviso, linkTexto, useAcesso } from "../conta/comum";
import { Estrelas } from "./avaliacoes";

type Situacao = "pending" | "published" | "rejected";
type Lugar = { name: string; slug: string; destinations: { name: string; slug: string } } | null;
type Linha = {
  id: string; rating: number; author_name: string; comment: string; status: Situacao; created_at: string;
  beaches: Lugar; attractions: Lugar;
};

const nomes: Record<Situacao, string> = { pending: "Para aprovar", published: "Publicadas", rejected: "Recusadas" };
const LIMITE = 100;

export function Moderacao() {
  const acesso = useAcesso();
  const pode = acesso.equipe || acesso.editor;
  const [situacao, setSituacao] = useState<Situacao>("pending");
  const [lista, setLista] = useState<Linha[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [recado, setRecado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  const abrir = useCallback(async () => {
    if (!supabase || !pode) return;
    const lugar = "(name, slug, destinations(name, slug))";
    const { data, error } = await supabase.from("reviews")
      .select(`id, rating, author_name, comment, status, created_at, beaches${lugar}, attractions${lugar}`)
      .eq("status", situacao).order("created_at", { ascending: situacao === "pending" }).limit(LIMITE)
      .overrideTypes<Linha[], { merge: false }>();
    setFalhou(Boolean(error));
    setLista(data);
  }, [pode, situacao]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  if (!supabase) return <AindaFechado />;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (acesso.carregando) return <p role="status" className="text-lg">Abrindo…</p>;
  if (!pode) return <div className="space-y-5 text-lg"><p>Esta página é só para a equipe do Aluga Porto.</p><Link href="/conta" className={botaoEscuro}>Ir para minha conta</Link></div>;

  async function decidir(a: Linha, status: Situacao) {
    setOcupado(true);
    const { data, error } = await supabase!.from("reviews").update({ status }).eq("id", a.id).eq("status", a.status).select("id");
    await abrir();
    setOcupado(false);
    setRecado(error || data.length !== 1
      ? { tipo: "erro", texto: "Não conseguimos salvar. Confira a lista e tente de novo." }
      : { tipo: "ok", texto: status === "published" ? "Avaliação publicada." : "Avaliação recusada. Os visitantes não veem." });
  }

  return (
    <div className="max-w-4xl text-lg">
      <label className="font-semibold">Situação
        <select value={situacao} onChange={(e) => { setLista(null); setRecado(null); setSituacao(e.target.value as Situacao); }} className="mt-1 block min-h-12 rounded-lg border border-tinta/40 bg-white px-4">
          {Object.entries(nomes).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
        </select>
      </label>
      <p className="mt-4">Publique elogios e críticas. Recuse ofensa, propaganda, dado pessoal ou texto que não fala do lugar.</p>
      {recado && <div className="mt-5"><Aviso tipo={recado.tipo}>{recado.texto}</Aviso></div>}
      {!lista && <p role="status" className="mt-5">Abrindo…</p>}
      {lista?.length === 0 && <p className="mt-5">Nenhuma avaliação nesta situação.</p>}
      {lista?.length === LIMITE && <p className="mt-5">Mostrando {LIMITE}. As outras aparecem conforme você decide.</p>}
      <ul className="mt-5 space-y-5">
        {lista?.map((a) => {
          const lugar = (a.beaches ?? a.attractions)!;
          return (
            <li key={a.id} className="rounded-2xl border border-tinta/20 p-5">
              <h2 className="text-xl font-semibold break-words"><Link className={linkTexto} href={linkDaFicha(a.beaches ? "praias" : "atracoes", lugar)}>{lugar.name}</Link>, {lugar.destinations.name}</h2>
              <Estrelas nota={a.rating} />
              <p className="mt-2 break-words whitespace-pre-line">{a.comment}</p>
              <p className="mt-2 text-base break-words">{a.author_name}, {new Date(a.created_at).toLocaleDateString("pt-BR")}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {a.status !== "published" && <button type="button" disabled={ocupado} onClick={() => decidir(a, "published")} className={botaoEscuro}>Publicar</button>}
                {a.status !== "rejected" && <button type="button" disabled={ocupado} onClick={() => decidir(a, "rejected")} className={botaoLinha}>{a.status === "published" ? "Tirar do ar" : "Recusar"}</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

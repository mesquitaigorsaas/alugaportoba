"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CAMPOS_CARTAO, type Cartao } from "@/lib/anuncios";
import { supabase } from "@/lib/supabase";
import { botaoEscuro } from "../blocos";
import { CartaoDaHospedagem } from "./cartao";

/** Hospedagens escolhidas no painel. Sem nenhuma, a seção não aparece. */
export function Destaques() {
  const [lista, setLista] = useState<Cartao[]>([]);
  useEffect(() => {
    if (!supabase) return;
    let ativo = true;
    supabase.from("accommodations").select(CAMPOS_CARTAO).eq("status", "published").eq("featured", true)
      .order("updated_at", { ascending: false }).limit(6).overrideTypes<Cartao[], { merge: false }>()
      .then(({ data }) => { if (ativo && data) setLista(data); });
    return () => { ativo = false; };
  }, []);
  if (lista.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
      <h2 className="text-3xl leading-[1.08] font-bold sm:text-5xl">Hospedagens em destaque</h2>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{lista.map((a) => <CartaoDaHospedagem key={a.id} a={a} />)}</ul>
      <Link href="/hospedagens" className={`${botaoEscuro} mt-8`}>Ver todas as hospedagens</Link>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

let pedido: Promise<Record<string, string | null>> | null = null;

// Uma consulta por visita, mesmo com vários destinos na página.
function buscar() {
  pedido ??= (async () => {
    const { data } = await supabase!.from("destinations").select("slug, description").eq("status", "published");
    return Object.fromEntries((data ?? []).map((d) => [d.slug, d.description]));
  })();
  return pedido;
}

/** Texto escrito no painel. Sem ele, fica o texto original do site. */
export function ResumoDoDestino({ slug, padrao }: { slug: string; padrao: string }) {
  const [texto, setTexto] = useState(padrao);
  useEffect(() => {
    if (!supabase) return;
    let ativo = true;
    void buscar().then((t) => { if (ativo && t[slug]) setTexto(t[slug]); });
    return () => { ativo = false; };
  }, [slug]);
  return texto;
}

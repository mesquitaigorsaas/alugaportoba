"use client";

import { useEffect } from "react";
import { destinos } from "@/lib/site";

const partes: Record<string, string> = { praias: "p", "o-que-fazer": "p", hospedagens: "h" };

/** Página publicada depois da última montagem do site: abre pela versão que lê direto do banco. */
export function EnderecoNovo() {
  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const [parte, destino, slug, ...resto] = window.location.pathname.slice(base.length).split("/").filter(Boolean);
    if (!partes[parte] || !destinos.some((d) => d.slug === destino) || resto.length) return;
    window.location.replace(slug ? `${base}/${parte}/ver/?${partes[parte]}=${destino}/${encodeURIComponent(slug)}` : `${base}/${parte}/?destino=${destino}`);
  }, []);
  return null;
}

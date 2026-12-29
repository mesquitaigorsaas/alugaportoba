import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo } from "@/components/blocos";
import { FichaPeloEndereco } from "@/components/guia/ficha";

export const metadata: Metadata = { title: "O que fazer", robots: { index: false, follow: true } };

export default function Pagina() {
  return <Corpo><Suspense fallback={<p>Abrindo o guia…</p>}><FichaPeloEndereco tipo="atracoes" /></Suspense></Corpo>;
}

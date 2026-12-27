import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo } from "@/components/blocos";
import { PaginaDaFicha } from "@/components/guia/ficha";

export const metadata: Metadata = { title: "O que fazer" };

export default function Pagina() {
  return <Corpo><Suspense fallback={<p>Abrindo o guia…</p>}><PaginaDaFicha tipo="atracoes" /></Suspense></Corpo>;
}

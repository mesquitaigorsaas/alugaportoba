import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Moderacao } from "@/components/guia/moderacao";

export const metadata: Metadata = { title: "Avaliações do guia", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Avaliações do guia" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><Moderacao /></Suspense></Corpo>
    </>
  );
}

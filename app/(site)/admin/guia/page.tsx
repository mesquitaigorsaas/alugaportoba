import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { EdicaoDoGuia } from "@/components/guia/edicao";

export const metadata: Metadata = { title: "Editar o guia", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Editar o guia" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><EdicaoDoGuia /></Suspense></Corpo>
    </>
  );
}

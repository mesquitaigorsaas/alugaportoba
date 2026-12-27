import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { EditorAnuncio } from "@/components/anuncios/editor";

export const metadata: Metadata = { title: "Seu anúncio", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Seu anúncio" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><EditorAnuncio /></Suspense></Corpo>
    </>
  );
}

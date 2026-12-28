import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Aprovacao } from "@/components/anuncios/aprovacao";

export const metadata: Metadata = { title: "Anúncios e denúncias", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Anúncios e denúncias" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><Aprovacao /></Suspense></Corpo>
    </>
  );
}

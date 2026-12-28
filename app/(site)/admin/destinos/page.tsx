import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Destinos } from "@/components/admin/destinos";

export const metadata: Metadata = { title: "Destinos", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Destinos" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><Destinos /></Suspense></Corpo>
    </>
  );
}

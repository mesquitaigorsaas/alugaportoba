import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Planos } from "@/components/admin/planos";

export const metadata: Metadata = { title: "Planos", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Planos" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><Planos /></Suspense></Corpo>
    </>
  );
}

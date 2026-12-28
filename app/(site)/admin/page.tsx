import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Resumo } from "@/components/admin/resumo";

export const metadata: Metadata = { title: "Administração", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Administração" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><Resumo /></Suspense></Corpo>
    </>
  );
}

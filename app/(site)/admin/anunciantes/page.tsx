import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Anunciantes } from "@/components/admin/anunciantes";

export const metadata: Metadata = { title: "Anunciantes", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Anunciantes" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><Anunciantes /></Suspense></Corpo>
    </>
  );
}

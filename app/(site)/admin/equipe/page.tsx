import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Equipe } from "@/components/admin/equipe";

export const metadata: Metadata = { title: "Equipe", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Equipe" />
      <Corpo><Suspense fallback={<p>Abrindo…</p>}><Equipe /></Suspense></Corpo>
    </>
  );
}

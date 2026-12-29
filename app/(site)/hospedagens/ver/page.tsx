import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo } from "@/components/blocos";
import { Hospedagem } from "@/components/anuncios/hospedagem";

export const metadata: Metadata = { title: "Hospedagem", robots: { index: false, follow: true } };

export default function Pagina() {
  return (
    <>
      <Corpo><Suspense fallback={<p>Abrindo a hospedagem…</p>}><Hospedagem /></Suspense></Corpo>
    </>
  );
}

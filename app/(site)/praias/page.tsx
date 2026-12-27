import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { GuiaCompleto } from "@/components/guia/lista";
import { fotos } from "@/lib/fotos";

export const metadata: Metadata = { title: "Guia de praias" };

export default function Praias() {
  return (
    <>
      <Topo titulo="Guia de praias" foto={fotos.espelhoMata}>
        <p>Como é cada praia, como chegar, que estrutura encontrar e as hospedagens do destino.</p>
      </Topo>
      <Corpo><Suspense fallback={<p>Abrindo o guia…</p>}><GuiaCompleto tipo="praias" /></Suspense></Corpo>
    </>
  );
}

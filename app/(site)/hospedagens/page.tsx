import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { Resultados } from "@/components/resultados";
import { fotos } from "@/lib/fotos";

export const metadata: Metadata = { title: "Hospedagens" };

export default function Hospedagens() {
  return (
    <>
      <Topo titulo="Hospedagens no Litoral Sul da Bahia" foto={fotos.espelho}>
        <p>Escolha o destino e o tipo de hospedagem. O contato é direto com o anunciante.</p>
      </Topo>
      <Corpo><Suspense fallback={<p>Carregando a busca...</p>}><Resultados /></Suspense></Corpo>
    </>
  );
}

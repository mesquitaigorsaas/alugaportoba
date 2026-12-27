import type { Metadata } from "next";
import { Suspense } from "react";
import { Corpo, Topo } from "@/components/blocos";
import { GuiaCompleto } from "@/components/guia/lista";
import { fotos } from "@/lib/fotos";

export const metadata: Metadata = { title: "O que fazer" };

export default function OQueFazer() {
  return (
    <>
      <Topo titulo="O que fazer no Litoral Sul da Bahia" foto={fotos["porto-seguro"]}>
        <p>História, natureza, passeios e programas em família nos quatro destinos.</p>
      </Topo>
      <Corpo><Suspense fallback={<p>Abrindo o guia…</p>}><GuiaCompleto tipo="atracoes" /></Suspense></Corpo>
    </>
  );
}

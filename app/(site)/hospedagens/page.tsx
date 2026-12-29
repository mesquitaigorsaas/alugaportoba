import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Resultados } from "@/components/resultados";
import cabralzinho from "@/public/marca/cabralzinho-mapa.webp";

import { dadosDaPagina } from "@/lib/seo";

export const metadata: Metadata = dadosDaPagina({
  titulo: "Hospedagens no Litoral Sul da Bahia",
  descricao: "Busque pousadas, hotéis, casas e quartos em Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva e fale direto com o anunciante.",
  caminho: "/hospedagens/",
});

export default function Hospedagens() {
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] gap-x-4 px-4 pt-6 pb-12 sm:px-6 sm:pb-16 lg:grid-cols-[7rem_1fr] lg:gap-x-5 xl:grid-cols-[11rem_1fr] xl:gap-x-6 lg:pt-8">
      <h1 className="self-center text-4xl leading-[1.05] font-bold sm:text-5xl lg:col-start-2 lg:row-start-1 lg:mb-5 lg:self-start">Busque sua hospedagem</h1>
      <Image src={cabralzinho} alt="Cabralzinho, mascote do Aluga Porto, lendo um mapa das praias da Bahia" priority className="h-40 w-auto lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-auto lg:w-full lg:self-end" />
      <Suspense fallback={<p className="col-span-full text-lg lg:col-span-1 lg:col-start-2">Carregando a busca…</p>}><Resultados /></Suspense>
    </div>
  );
}

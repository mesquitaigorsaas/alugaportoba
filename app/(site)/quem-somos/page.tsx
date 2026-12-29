import type { Metadata } from "next";
import Image from "next/image";
import { Corpo, Topo } from "@/components/blocos";
import cabralzinho from "@/public/marca/cabralzinho.webp";

import { dadosDaPagina } from "@/lib/seo";

export const metadata: Metadata = dadosDaPagina({
  titulo: "Quem somos",
  descricao: "Conheça o Aluga Porto, que aproxima turistas e hospedagens de Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva.",
  caminho: "/quem-somos/",
});

export default function QuemSomos() {
  return (
    <>
      <Topo titulo="Quem somos">
        <p>O Aluga Porto conecta turistas às hospedagens de Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva.</p>
      </Topo>
      <Corpo>
        <div className="grid items-center gap-10 md:grid-cols-[2fr_1fr]">
          <div className="space-y-8 text-lg">
            <section><h2 className="text-2xl font-semibold">Nossa missão</h2><p className="mt-2">Oferecer uma plataforma simples, confiável e intuitiva para que viajantes encontrem hospedagens de qualidade e proprietários divulguem seus imóveis de forma clara e organizada.</p></section>
            <section><h2 className="text-2xl font-semibold">Nossa visão</h2><p className="mt-2">Ser a principal referência em busca de hospedagem no sul da Bahia, com transparência, facilidade de uso e diversidade de opções.</p></section>
            <section><h2 className="text-2xl font-semibold">Nosso objetivo</h2><p className="mt-2">Aproximar turistas e proprietários, valorizando a hospitalidade local. A negociação e a contratação são feitas diretamente entre visitante e anunciante.</p></section>
          </div>
          <Image src={cabralzinho} alt="Cabralzinho, mascote do Aluga Porto" className="mx-auto h-96 w-auto" />
        </div>
      </Corpo>
    </>
  );
}

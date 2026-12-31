import type { Metadata } from "next";
import Image from "next/image";
import { Corpo, Topo } from "@/components/blocos";
import { fichasPublicadas } from "@/lib/conteudo";
import { GuiaCompleto } from "@/components/guia/lista";
import { fotos } from "@/lib/fotos";
import cabralzinho from "@/public/marca/cabralzinho-rede.webp";

import { dadosDaPagina } from "@/lib/seo";

export const metadata: Metadata = dadosDaPagina({
  titulo: "Praias de Porto Seguro, Arraial, Trancoso e Caraíva",
  descricao: "Guia de praias do Litoral Sul da Bahia: como é cada uma, como chegar, que estrutura encontrar e onde ficar por perto.",
  caminho: "/praias/",
});

export default async function Praias() {
  return (
    <>
      <Topo
        titulo="Guia de praias"
        foto={fotos.espelhoMata}
        mascote={<Image src={cabralzinho} alt="Cabralzinho, mascote do Aluga Porto, tocando violão em uma rede entre dois coqueiros" priority className="mt-6 -mb-10 ml-auto h-auto w-72 sm:-mb-14 sm:w-96 lg:absolute lg:right-6 lg:bottom-0 lg:my-0 lg:w-[23rem] xl:w-[32rem]" />}
      >
        <p>Como é cada praia, como chegar, que estrutura encontrar e as hospedagens do destino.</p>
      </Topo>
      <Corpo><GuiaCompleto tipo="praias" inicial={await fichasPublicadas("praias")} /></Corpo>
    </>
  );
}

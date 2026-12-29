import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { fichasPublicadas } from "@/lib/conteudo";
import { GuiaCompleto } from "@/components/guia/lista";
import { fotos } from "@/lib/fotos";

import { dadosDaPagina } from "@/lib/seo";

export const metadata: Metadata = dadosDaPagina({
  titulo: "Praias de Porto Seguro, Arraial, Trancoso e Caraíva",
  descricao: "Guia de praias do Litoral Sul da Bahia: como é cada uma, como chegar, que estrutura encontrar e onde ficar por perto.",
  caminho: "/praias/",
});

export default async function Praias() {
  return (
    <>
      <Topo titulo="Guia de praias" foto={fotos.espelhoMata}>
        <p>Como é cada praia, como chegar, que estrutura encontrar e as hospedagens do destino.</p>
      </Topo>
      <Corpo><GuiaCompleto tipo="praias" inicial={await fichasPublicadas("praias")} /></Corpo>
    </>
  );
}

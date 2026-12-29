import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { fichasPublicadas } from "@/lib/conteudo";
import { GuiaCompleto } from "@/components/guia/lista";
import { fotos } from "@/lib/fotos";

import { dadosDaPagina } from "@/lib/seo";

export const metadata: Metadata = dadosDaPagina({
  titulo: "O que fazer em Porto Seguro, Arraial, Trancoso e Caraíva",
  descricao: "Centros históricos, natureza, passeios e programas em família no Litoral Sul da Bahia, com onde fica e o que saber antes de ir.",
  caminho: "/o-que-fazer/",
});

export default async function OQueFazer() {
  return (
    <>
      <Topo titulo="O que fazer no Litoral Sul da Bahia" foto={fotos["porto-seguro"]}>
        <p>História, natureza, passeios e programas em família nos quatro destinos.</p>
      </Topo>
      <Corpo><GuiaCompleto tipo="atracoes" inicial={await fichasPublicadas("atracoes")} /></Corpo>
    </>
  );
}

import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { Cadastro } from "@/components/conta/cadastro";

export const metadata: Metadata = { title: "Criar conta de anunciante" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Criar conta de anunciante"><p>Para pousadas, hotéis, imóveis de temporada e administradores.</p></Topo>
      <Corpo><Cadastro /></Corpo>
    </>
  );
}

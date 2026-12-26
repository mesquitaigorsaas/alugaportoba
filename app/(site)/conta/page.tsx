import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { Painel } from "@/components/conta/painel";

export const metadata: Metadata = { title: "Área do anunciante" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Área do anunciante" />
      <Corpo><Painel /></Corpo>
    </>
  );
}

import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { NovaSenha } from "@/components/conta/senha";

export const metadata: Metadata = { title: "Criar nova senha" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Criar nova senha" />
      <Corpo><NovaSenha /></Corpo>
    </>
  );
}

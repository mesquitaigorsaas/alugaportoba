import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { Entrar } from "@/components/conta/entrar";

export const metadata: Metadata = { title: "Entrar" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Entrar" />
      <Corpo><Entrar /></Corpo>
    </>
  );
}

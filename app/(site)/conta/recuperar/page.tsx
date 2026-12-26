import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { Recuperar } from "@/components/conta/senha";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Recuperar senha"><p>Enviamos um link para você criar outra senha.</p></Topo>
      <Corpo><Recuperar /></Corpo>
    </>
  );
}

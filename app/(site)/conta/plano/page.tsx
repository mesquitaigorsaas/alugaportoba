import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { MeuPlano } from "@/components/conta/plano";

export const metadata: Metadata = { title: "Seu plano", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Seu plano" />
      <Corpo><MeuPlano /></Corpo>
    </>
  );
}

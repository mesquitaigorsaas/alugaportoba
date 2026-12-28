import type { Metadata } from "next";
import { Corpo, Topo } from "@/components/blocos";
import { Assinaturas } from "@/components/admin/assinaturas";

export const metadata: Metadata = { title: "Assinaturas", robots: { index: false } };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Assinaturas" />
      <Corpo><Assinaturas /></Corpo>
    </>
  );
}

import type { Metadata } from "next";
import { CartoesDestinos, Corpo, Topo } from "@/components/blocos";
import { fotos } from "@/lib/fotos";

export const metadata: Metadata = { title: "Guia de praias" };

export default function Praias() {
  return (
    <>
      <Topo titulo="Guia de praias" foto={fotos.espelhoMata}>
        <p>Cada praia terá sua página, com descrição, como chegar, estrutura, dicas e hospedagens próximas.</p>
      </Topo>
      <Corpo>
        <h2 className="text-3xl font-bold">Estamos conferindo as informações</h2>
        <p className="mt-3 mb-8 max-w-2xl text-lg">Acesso e estrutura mudam com o tempo. Por isso, cada texto passa por revisão antes de ser publicado. Enquanto isso, conheça os destinos.</p>
        <CartoesDestinos />
      </Corpo>
    </>
  );
}

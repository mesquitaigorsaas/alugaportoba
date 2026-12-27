import type { Metadata } from "next";
import { CartoesDestinos, Corpo, Topo } from "@/components/blocos";
import { fotos } from "@/lib/fotos";

export const metadata: Metadata = { title: "O que fazer" };

const temas = [
  ["Passeios", "Barcos, trilhas e saídas pela região."],
  ["Natureza", "Atrações naturais e áreas para visitar."],
  ["Gastronomia", "Onde comer em cada destino."],
  ["Cultura e história", "Lugares e tradições do litoral."],
  ["Vida noturna", "Programas para depois do pôr do sol."],
  ["Em família", "Atividades para todas as idades."],
  ["Compras", "Lojas, feiras e artesanato."],
];

export default function OQueFazer() {
  return (
    <>
      <Topo titulo="O que fazer no Litoral Sul da Bahia" foto={fotos["porto-seguro"]}>
        <p>O guia será organizado por destino e pelos temas abaixo. As sugestões entram depois de conferidas.</p>
      </Topo>
      <Corpo>
        <dl className="grid gap-x-10 sm:grid-cols-2">
          {temas.map(([nome, texto]) => (
            <div key={nome} className="border-b border-tinta/15 py-4">
              <dt className="text-xl font-semibold">{nome}</dt>
              <dd className="mt-1">{texto}</dd>
            </div>
          ))}
        </dl>
        <h2 className="mt-14 mb-6 text-3xl font-bold">Conheça os destinos</h2>
        <CartoesDestinos />
      </Corpo>
    </>
  );
}

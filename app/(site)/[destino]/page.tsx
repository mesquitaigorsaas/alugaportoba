import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { botaoLinha, botaoSol, Topo } from "@/components/blocos";
import { fotos } from "@/lib/fotos";
import { destinos } from "@/lib/site";

type Props = { params: Promise<{ destino: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return destinos.map((d) => ({ destino: d.slug }));
}

async function buscar(params: Props["params"]) {
  const { destino } = await params;
  return destinos.find((d) => d.slug === destino) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await buscar(params);
  return { title: `${d.nome}: hospedagens e turismo`, description: d.resumo };
}

export default async function PaginaDestino({ params }: Props) {
  const d = await buscar(params);
  return (
    <>
      <Topo titulo={d.nome} foto={fotos[d.slug]}>
        <p>{d.resumo}</p>
        <Link href={`/hospedagens?destino=${d.slug}`} className={`${botaoSol} mt-6`}>Buscar hospedagens</Link>
      </Topo>
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-2">
        <section>
          <h2 className="text-3xl font-bold">Praias</h2>
          <p className="mt-3 text-lg">O guia de praias de {d.nome} está em revisão e será publicado aqui.</p>
          <Link href="/praias" className={`${botaoLinha} mt-6`}>Sobre o guia de praias</Link>
        </section>
        <section>
          <h2 className="text-3xl font-bold">O que fazer</h2>
          <p className="mt-3 text-lg">Passeios, gastronomia, cultura e atividades entram depois da mesma conferência.</p>
          <Link href="/o-que-fazer" className={`${botaoLinha} mt-6`}>Ver os temas do guia</Link>
        </section>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { botaoSol, Corpo, Topo } from "@/components/blocos";
import { ResumoDoDestino } from "@/components/resumo-destino";
import { GuiaDoDestino } from "@/components/guia/lista";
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
        <p><ResumoDoDestino slug={d.slug} padrao={d.resumo} /></p>
        <Link href={`/hospedagens?destino=${d.slug}`} className={`${botaoSol} mt-6`}>Buscar hospedagens</Link>
      </Topo>
      <Corpo>
        <section>
          <h2 className="text-3xl font-bold">Praias</h2>
          <GuiaDoDestino tipo="praias" destino={d.slug} />
        </section>
        <section className="mt-14">
          <h2 className="text-3xl font-bold">O que fazer</h2>
          <GuiaDoDestino tipo="atracoes" destino={d.slug} />
        </section>
      </Corpo>
    </>
  );
}

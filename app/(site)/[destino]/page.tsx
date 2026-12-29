import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { botaoSol, Corpo, Topo } from "@/components/blocos";
import { ResumoDoDestino } from "@/components/resumo-destino";
import { GuiaDoDestino } from "@/components/guia/lista";
import { fotos } from "@/lib/fotos";
import { fichasPublicadas } from "@/lib/conteudo";
import { dadosDaPagina, resumir } from "@/lib/seo";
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
  return dadosDaPagina({
    titulo: `${d.nome}: praias, passeios e hospedagens`,
    descricao: resumir(`${d.nome}, Litoral Sul da Bahia. ${d.resumo} Veja as praias, o que fazer e onde ficar.`),
    caminho: `/${d.slug}/`,
    imagem: `/compartilhar-${d.slug}.jpg`,
    alt: fotos[d.slug].alt,
  });
}

export default async function PaginaDestino({ params }: Props) {
  const d = await buscar(params);
  const [praias, atracoes] = (await Promise.all([fichasPublicadas("praias"), fichasPublicadas("atracoes")]))
    .map((lista) => lista.filter((f) => f.destinations.slug === d.slug));
  return (
    <>
      <Topo titulo={d.nome} foto={fotos[d.slug]}>
        <p><ResumoDoDestino slug={d.slug} padrao={d.resumo} /></p>
        <Link href={`/hospedagens?destino=${d.slug}`} className={`${botaoSol} mt-6`}>Buscar hospedagens</Link>
      </Topo>
      <Corpo>
        <section>
          <h2 className="text-3xl font-bold">Praias</h2>
          <GuiaDoDestino tipo="praias" destino={d.slug} inicial={praias} />
        </section>
        <section className="mt-14">
          <h2 className="text-3xl font-bold">O que fazer</h2>
          <GuiaDoDestino tipo="atracoes" destino={d.slug} inicial={atracoes} />
        </section>
      </Corpo>
    </>
  );
}

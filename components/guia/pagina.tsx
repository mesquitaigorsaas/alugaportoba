import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fichasPublicadas } from "@/lib/conteudo";
import { fotosDaFicha, guia, linkDaFicha, type Ficha, type Tipo } from "@/lib/guia";
import { absoluto, dadosDaPagina, resumir } from "@/lib/seo";
import { Corpo } from "../blocos";
import { DadosGoogle } from "../dados-google";
import { PaginaDaFicha } from "./ficha";

export type Endereco = { params: Promise<{ destino: string; slug: string }> };

export const enderecosDoGuia = async (tipo: Tipo) =>
  (await fichasPublicadas(tipo)).map((f) => ({ destino: f.destinations.slug, slug: f.slug }));

async function buscar(tipo: Tipo, { params }: Endereco) {
  const { destino, slug } = await params;
  return (await fichasPublicadas(tipo)).find((f) => f.slug === slug && f.destinations.slug === destino) ?? notFound();
}

function imagem(tipo: Tipo, f: Ficha) {
  const foto = fotosDaFicha(tipo, f)[0];
  if (!foto) return {};
  const src = typeof foto.src === "string" ? foto.src : foto.src.src;
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  // O endereço completo do site já traz a subpasta.
  return { imagem: src.startsWith(`${base}/`) ? src.slice(base.length) : src, alt: foto.alt };
}

export async function metadadosDaFicha(tipo: Tipo, endereco: Endereco): Promise<Metadata> {
  const f = await buscar(tipo, endereco);
  return dadosDaPagina({
    titulo: `${f.name}, ${f.destinations.name}`,
    descricao: resumir(f.description),
    caminho: linkDaFicha(tipo, f),
    ...imagem(tipo, f),
  });
}

export async function FichaPronta({ tipo, endereco }: { tipo: Tipo; endereco: Endereco }) {
  const f = await buscar(tipo, endereco);
  const g = guia[tipo];
  const foto = imagem(tipo, f).imagem;
  const url = absoluto(linkDaFicha(tipo, f));
  return (
    <Corpo>
      <DadosGoogle dados={{ "@graph": [
        {
          "@type": tipo === "praias" ? "Beach" : "TouristAttraction",
          name: f.name, description: f.description, url, ...(foto && { image: absoluto(foto) }),
          address: { "@type": "PostalAddress", addressLocality: f.destinations.name, addressRegion: "BA", addressCountry: "BR" },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            [tipo === "praias" ? "Guia de praias" : "O que fazer", absoluto(`${g.base}/`)],
            [f.destinations.name, absoluto(`/${f.destinations.slug}/`)],
            [f.name, url],
          ].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
        },
      ] }} />
      <PaginaDaFicha tipo={tipo} chave={`${f.destinations.slug}/${f.slug}`} inicial={f} />
    </Corpo>
  );
}

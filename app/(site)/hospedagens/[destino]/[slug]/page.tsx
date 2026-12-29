import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Corpo } from "@/components/blocos";
import { PaginaDaHospedagem } from "@/components/anuncios/hospedagem";
import { DadosGoogle } from "@/components/dados-google";
import { exemplos, SLUG_EXEMPLO } from "@/lib/anuncio-exemplo";
import { enderecoDaFoto, linkDoAnuncio, ordenarFotos } from "@/lib/anuncios";
import { anunciosPublicados } from "@/lib/conteudo";
import { absoluto, dadosDaPagina, resumir } from "@/lib/seo";

type Props = { params: Promise<{ destino: string; slug: string }> };

export const dynamicParams = false;

const todos = async () => [...exemplos, ...await anunciosPublicados()];

export async function generateStaticParams() {
  return (await todos()).map((a) => ({ destino: a.destinations.slug, slug: a.slug }));
}

async function buscar(params: Props["params"]) {
  const { destino, slug } = await params;
  return (await todos()).find((a) => a.slug === slug && a.destinations.slug === destino) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await buscar(params);
  const exemplo = a.slug === SLUG_EXEMPLO;
  const capa = ordenarFotos(a.accommodation_images)[0];
  return dadosDaPagina({
    titulo: `${a.title}, ${a.destinations.name}`,
    descricao: exemplo ? "Anúncio de exemplo do Aluga Porto. Esta hospedagem não existe e não aceita reservas." : resumir(a.description),
    caminho: linkDoAnuncio(a),
    // Anúncio de exemplo nunca entra no Google.
    fora: exemplo,
    ...(capa && !exemplo && { imagem: enderecoDaFoto(capa.image_url), alt: capa.alt_text ?? a.title }),
  });
}

export default async function Pagina({ params }: Props) {
  const a = await buscar(params);
  return (
    <Corpo>
      {a.slug !== SLUG_EXEMPLO && (
        <DadosGoogle dados={{
          "@type": "LodgingBusiness",
          name: a.title, description: a.description, url: absoluto(linkDoAnuncio(a)),
          image: ordenarFotos(a.accommodation_images).map((f) => enderecoDaFoto(f.image_url)),
          address: { "@type": "PostalAddress", addressLocality: a.destinations.name, addressRegion: "BA", addressCountry: "BR" },
          amenityFeature: a.amenities.map((c) => ({ "@type": "LocationFeatureSpecification", name: c.name, value: true })),
        }} />
      )}
      <PaginaDaHospedagem chave={`${a.destinations.slug}/${a.slug}`} inicial={a} />
    </Corpo>
  );
}

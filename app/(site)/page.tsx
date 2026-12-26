import Image from "next/image";
import Link from "next/link";
import { botaoEscuro, botaoLinha, CartoesDestinos } from "@/components/blocos";
import { Busca } from "@/components/busca";
import { CenaPraia } from "@/components/ilustracoes";
import { categorias, linkWhatsApp } from "@/lib/site";
import cabralzinho from "@/public/marca/cabralzinho.webp";
import cabralzinhoCelular from "@/public/marca/cabralzinho-celular.webp";

const secao = "mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20";
const h2 = "text-3xl font-bold sm:text-4xl";

export default function Inicio() {
  return (
    <>
      <section className="relative overflow-hidden bg-mar-claro">
        <div className="absolute inset-x-0 bottom-0 h-64 bg-[#efd3a4] sm:h-32 lg:hidden" />
        <CenaPraia className="absolute inset-x-0 bottom-62 h-80 w-full sm:bottom-32 sm:h-104 lg:bottom-0 lg:h-full" />
        <div className="relative mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-16">
          <div className="lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <div className="lg:pb-24">
              <h1 className="max-w-xl text-4xl leading-[1.08] font-bold sm:text-6xl">Encontre sua hospedagem perfeita!</h1>
              <p className="mt-4 max-w-lg text-lg sm:text-xl">
                Descubra pousadas, hotéis, casas de temporada, apartamentos e experiências em Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva.
              </p>
            </div>
            <Image src={cabralzinho} alt="Cabralzinho, mascote do Aluga Porto" priority className="mx-auto mt-4 h-60 w-auto sm:h-80 lg:h-[24rem]" />
          </div>
          <div className="pb-10"><Busca /></div>
        </div>
      </section>

      <section id="destinos" className={secao}>
        <h2 className={h2}>Explore nossos destinos</h2>
        <div className="mt-8"><CartoesDestinos /></div>
      </section>

      <section className="bg-areia">
        <div className={`${secao} grid gap-8 lg:grid-cols-2`}>
          <div>
            <h2 className={h2}>Hospedagens em destaque</h2>
            <p className="mt-4 max-w-md text-lg">Ainda não há hospedagens publicadas. Os primeiros anúncios entram aqui assim que forem autorizados e conferidos.</p>
            <Link href="/anuncie" className={`${botaoEscuro} mt-6`}>Anunciar minha hospedagem</Link>
          </div>
          <div>
            <h3 className="text-xl font-semibold">Busque pelo tipo de hospedagem</h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-6">
              {categorias.map((c) => (
                <li key={c.slug} className="border-b border-tinta/20">
                  <Link href={`/hospedagens?tipo=${c.slug}`} className="block py-3 font-medium hover:text-mar hover:underline">{c.nome}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={`${secao} grid gap-12 md:grid-cols-2`}>
        <div>
          <h2 className={h2}>Descubra as praias mais incríveis da região!</h2>
          <p className="mt-4 text-lg">Um guia por destino, com acesso, estrutura e dicas de cada praia.</p>
          <Link href="/praias" className={`${botaoLinha} mt-6`}>Explorar guia de praias</Link>
        </div>
        <div>
          <h2 className={h2}>O que fazer além da praia</h2>
          <p className="mt-4 text-lg">Passeios, trilhas, barcos, gastronomia, vida noturna, história e atividades em família.</p>
          <Link href="/o-que-fazer" className={`${botaoLinha} mt-6`}>Ver o que fazer</Link>
        </div>
      </section>

      <section className="bg-tinta text-white">
        <div className="mx-auto grid max-w-6xl items-end gap-6 px-4 pt-14 sm:px-6 md:grid-cols-[1.6fr_1fr]">
          <div className="md:pb-16">
            <h2 className={h2}>Sua hospedagem merece ser encontrada!</h2>
            <p className="mt-4 max-w-xl text-lg">Anuncie no Aluga Porto e apresente sua propriedade a quem planeja conhecer o Litoral Sul da Bahia.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/anuncie" className="inline-flex min-h-12 items-center rounded-lg bg-sol px-6 py-3 font-semibold text-tinta hover:bg-white">Quero anunciar</Link>
              <a href={linkWhatsApp("Olá! Quero anunciar minha hospedagem no Aluga Porto.")} className="inline-flex min-h-12 items-center rounded-lg border-2 border-white px-6 py-3 font-semibold hover:bg-white hover:text-tinta">Falar no WhatsApp</a>
            </div>
          </div>
          <Image src={cabralzinhoCelular} alt="" className="mx-auto h-72 w-auto md:h-80" />
        </div>
      </section>
    </>
  );
}

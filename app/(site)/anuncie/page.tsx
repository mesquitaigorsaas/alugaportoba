import type { Metadata } from "next";
import Link from "next/link";
import { botaoClaro, botaoLinha, botaoSol, Corpo, Topo } from "@/components/blocos";
import { exemplos } from "@/lib/anuncio-exemplo";
import { linkDoAnuncio } from "@/lib/anuncios";
import { fotos } from "@/lib/fotos";
import { linkWhatsApp } from "@/lib/site";

import { dadosDaPagina } from "@/lib/seo";

export const metadata: Metadata = dadosDaPagina({
  titulo: "Anuncie sua hospedagem",
  descricao: "Divulgue sua pousada, hotel ou casa de temporada em Porto Seguro, Arraial d’Ajuda, Trancoso ou Caraíva, sem comissão sobre reservas.",
  caminho: "/anuncie/",
});

const vantagens = [
  ["Sem comissão sobre reservas", "O hóspede combina e paga direto a você."],
  ["Uma página só sua", "Fotos, descrição, comodidades e localização em um só lugar."],
  ["Contato pelo WhatsApp", "O interessado chama você sem intermediários."],
];

export default function Anuncie() {
  return (
    <>
      <Topo titulo="Sua hospedagem merece ser encontrada!" foto={fotos.coqueiros}>
        <p>Para pousadas, hotéis, casas de temporada, apartamentos, flats, chalés e administradores de imóveis.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className={botaoSol} href="/conta/cadastro">Quero anunciar</Link>
          <a className={botaoClaro} href={linkWhatsApp("Olá! Quero anunciar minha hospedagem no Aluga Porto.")}>Tirar dúvidas no WhatsApp</a>
        </div>
      </Topo>
      <Corpo>
        <div className="grid gap-8 md:grid-cols-3">
          {vantagens.map(([titulo, texto]) => (
            <section key={titulo} className="border-t-4 border-sol pt-4">
              <h2 className="text-xl font-semibold">{titulo}</h2>
              <p className="mt-2 text-lg">{texto}</p>
            </section>
          ))}
        </div>
        <p className="mt-12 max-w-2xl text-lg">Crie sua conta, preencha as informações, envie as fotos e mande para aprovação. Todo anúncio é conferido antes de ser publicado.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className={botaoLinha} href={linkDoAnuncio(exemplos[0])}>Ver um anúncio de exemplo</Link>
          <Link className={botaoLinha} href="/#planos">Ver planos e preços</Link>
        </div>
      </Corpo>
    </>
  );
}

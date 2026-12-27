import type { Metadata } from "next";
import { botaoSol, Corpo, Topo } from "@/components/blocos";
import { fotos } from "@/lib/fotos";
import { linkWhatsApp } from "@/lib/site";

export const metadata: Metadata = { title: "Anuncie sua hospedagem" };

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
        <a className={`${botaoSol} mt-6`} href={linkWhatsApp("Olá! Quero anunciar minha hospedagem no Aluga Porto.")}>Quero anunciar</a>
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
        <p className="mt-12 max-w-2xl text-lg">O cadastro pelo site ainda não está aberto. Por enquanto, o primeiro contato é pelo WhatsApp. Todo anúncio é conferido antes de ser publicado.</p>
      </Corpo>
    </>
  );
}

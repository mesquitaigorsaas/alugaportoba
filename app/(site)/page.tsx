import Image from "next/image";
import Link from "next/link";
import { botaoClaro, botaoSol, CartoesDestinos } from "@/components/blocos";
import { Busca } from "@/components/busca";
import { Destaques } from "@/components/anuncios/destaques";
import { CartoesDosPlanos } from "@/components/planos";
import { Promocao } from "@/components/promocao";
import { Certo } from "@/components/icones";
import { fotos } from "@/lib/fotos";
import { FotoDoSite } from "@/components/foto-do-site";
import { DadosGoogle } from "@/components/dados-google";
import { dadosDaPagina, SITE } from "@/lib/seo";
import { EMAIL, FACEBOOK, INSTAGRAM, linkWhatsApp, WHATSAPP } from "@/lib/site";
import cabralzinho from "@/public/marca/cabralzinho-praia.webp";
import cabralzinhoCelular from "@/public/marca/cabralzinho-celular.webp";

export const metadata = dadosDaPagina({
  descricao: "Pousadas, hotéis, casas de temporada, praias e passeios em Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva. Fale direto com o anunciante.",
  caminho: "/",
});

const empresa = {
  "@graph": [
    { "@type": "WebSite", name: "Aluga Porto", url: `${SITE}/`, inLanguage: "pt-BR" },
    { "@type": "Organization", name: "Aluga Porto", url: `${SITE}/`, logo: `${SITE}/marca/logo.png`, email: EMAIL, telephone: `+${WHATSAPP}`, sameAs: [INSTAGRAM, FACEBOOK] },
  ],
};

const largura = "mx-auto max-w-6xl px-4 sm:px-6";
const h2 = "text-3xl leading-[1.08] font-bold sm:text-5xl";

const passos = [
  ["Escolha o destino", "Diga para onde vai e que tipo de lugar procura."],
  ["Veja os detalhes", "Fotos, comodidades e localização na página de cada hospedagem."],
  ["Combine direto", "Tire dúvidas e feche com o anunciante pelo WhatsApp."],
];

const vantagens = [
  ["Sem comissão sobre reservas", "O hóspede combina e paga direto a você."],
  ["Uma página só sua", "Fotos, descrição, comodidades e localização."],
  ["Contato no seu WhatsApp", "O interessado fala com você, sem intermediários."],
];

export default function Inicio() {
  return (
    <>
      <DadosGoogle dados={empresa} />
      <section className="relative isolate bg-tinta text-white">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <FotoDoSite foto={fotos.espelho} primeira className="object-cover object-[42%_50%] sm:object-[62%_50%]" />
          <div className="absolute inset-0 bg-linear-to-b from-tinta/90 via-tinta/55 to-tinta/10 lg:bg-linear-to-r lg:from-tinta/90 lg:via-tinta/50 lg:via-45% lg:to-transparent lg:to-80%" />
        </div>
        <div className={`${largura} relative pt-12 sm:pt-16 lg:pt-16`}>
          <h1 className="max-w-2xl text-[2.75rem] leading-[1.02] font-bold sm:text-7xl">Encontre sua hospedagem perfeita!</h1>
          <p className="mt-5 max-w-xl text-lg sm:text-xl">
            Pousadas, hotéis, casas de temporada e apartamentos em Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva. Você fala direto com quem te recebe.
          </p>
          <Image src={cabralzinho} alt="Cabralzinho, mascote do Aluga Porto, de óculos escuros em uma cadeira de praia, com um coco na mão" priority className="relative z-10 mt-2 ml-auto h-72 w-auto sm:h-96 lg:absolute lg:right-6 lg:bottom-[5.25rem] lg:mt-0 lg:h-[27rem]" />
          <div className="relative -mt-11 translate-y-10 text-tinta lg:mt-20"><Busca /></div>
        </div>
      </section>

      <section id="destinos" className={`lg:scroll-mt-22 ${largura} pt-24 pb-16 sm:pt-28 sm:pb-24`}>
        <div className="mb-8 max-w-2xl sm:mb-10">
          <h2 className={h2}>Quatro destinos, um litoral inteiro para viver</h2>
          <p className="mt-4 text-lg">Da Cidade Histórica de Porto Seguro ao rio de Caraíva. Qual é o seu?</p>
        </div>
        <CartoesDestinos />
      </section>

      <Destaques />

      <section className="overflow-hidden bg-mar text-white">
        <div className={`${largura} grid items-end gap-10 pt-16 sm:pt-24 lg:grid-cols-[1.1fr_1fr]`}>
          <div className="lg:pb-24">
            <h2 className={h2}>Combine tudo direto com o anunciante</h2>
            <ol className="mt-8 space-y-6">
              {passos.map(([titulo, texto], i) => (
                <li key={titulo} className="flex gap-4">
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-sol font-titulo text-xl font-bold text-tinta">{i + 1}</span>
                  <div><h3 className="text-xl font-semibold">{titulo}</h3><p className="mt-1 text-lg">{texto}</p></div>
                </li>
              ))}
            </ol>
            <a href={linkWhatsApp("Olá! Vim pelo site Aluga Porto e procuro hospedagem.")} className={`${botaoSol} mt-9`}>Pedir ajuda no WhatsApp</a>
          </div>
          <div className="relative flex items-end justify-center gap-2 sm:gap-4">
            <p className="mb-24 max-w-64 rounded-3xl rounded-br-md bg-white p-5 text-tinta shadow-xl sm:mb-44 sm:text-lg">
              Olá! Encontrei sua hospedagem no Aluga Porto e gostaria de saber mais.
            </p>
            <Image src={cabralzinhoCelular} alt="Cabralzinho mandando mensagem pelo celular" className="h-80 w-auto shrink-0 sm:h-[29rem]" />
          </div>
        </div>
      </section>

      <section className="bg-tinta text-white">
        <div className="grid lg:grid-cols-2">
          <div className="px-4 py-16 sm:px-6 sm:py-24 lg:ml-auto lg:w-full lg:max-w-[36rem] lg:pr-14">
            <h2 className={h2}>Sua hospedagem merece ser encontrada!</h2>
            <p className="mt-4 text-lg">O Aluga Porto está recebendo os primeiros anúncios. Apresente seu espaço a quem já planeja conhecer o Litoral Sul da Bahia.</p>
            <ul className="mt-8 space-y-5">
              {vantagens.map(([titulo, texto]) => (
                <li key={titulo} className="flex gap-3">
                  <Certo className="mt-0.5 size-6 shrink-0" />
                  <div><h3 className="text-lg font-semibold">{titulo}</h3><p className="text-white/85">{texto}</p></div>
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/anuncie" className={botaoSol}>Quero anunciar</Link>
              <a href={linkWhatsApp("Olá! Quero anunciar minha hospedagem no Aluga Porto.")} className={botaoClaro}>Falar no WhatsApp</a>
            </div>
          </div>
          <div className="relative flex min-h-72 flex-col justify-end px-4 pt-48 pb-8 sm:min-h-96 sm:px-6 lg:justify-center lg:px-14 lg:py-16">
            <FotoDoSite foto={fotos.coqueiros} alt={fotos.coqueiros.alt} className="object-cover" />
            <div className="relative"><Promocao /></div>
          </div>
        </div>
      </section>

      <section id="planos" className="-scroll-mt-4 bg-mar-claro">
        <div className={`${largura} py-16 sm:py-24`}>
          <h2 className={`${h2} max-w-3xl`}>Pague um valor fixo. O valor da reserva é todo seu.</h2>
          <p className="mt-4 max-w-2xl text-lg sm:text-xl">Escolha o plano, publique sua hospedagem e receba os interessados direto no seu WhatsApp.</p>
          <CartoesDosPlanos />
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import { botaoEscuro, botaoLinha, Corpo, Topo } from "@/components/blocos";
import { FACEBOOK, INSTAGRAM, linkWhatsApp } from "@/lib/site";
import cabralzinho from "@/public/marca/cabralzinho-celular.webp";

import { dadosDaPagina } from "@/lib/seo";

export const metadata: Metadata = dadosDaPagina({
  titulo: "Contato",
  descricao: "Fale com o Aluga Porto pelo WhatsApp para encontrar hospedagem ou anunciar no Litoral Sul da Bahia.",
  caminho: "/contato/",
});

export default function Contato() {
  return (
    <>
      <Topo titulo="Olá! Vamos conversar?" />
      <Corpo>
        <div className="grid items-center gap-10 md:grid-cols-[2fr_1fr]">
          <div className="space-y-10 text-lg">
            <section>
              <h2 className="text-2xl font-semibold">Procura hospedagem?</h2>
              <p className="mt-2">Conte para onde vai e quantas pessoas viajam.</p>
              <a className={`${botaoEscuro} mt-4`} href={linkWhatsApp("Olá! Vim pelo site Aluga Porto e procuro hospedagem.")}>Falar no WhatsApp</a>
            </section>
            <section>
              <h2 className="text-2xl font-semibold">Quer anunciar?</h2>
              <p className="mt-2">Proprietários, pousadas, hotéis e administradores de imóveis podem anunciar.</p>
              <a className={`${botaoLinha} mt-4`} href={linkWhatsApp("Olá! Quero anunciar minha hospedagem no Aluga Porto.")}>Quero anunciar</a>
            </section>
            <p>Também estamos no <a className="font-semibold text-mar underline" href={INSTAGRAM}>Instagram</a> e no <a className="font-semibold text-mar underline" href={FACEBOOK}>Facebook</a>.</p>
          </div>
          <Image src={cabralzinho} alt="Cabralzinho usando o celular" className="mx-auto h-96 w-auto" />
        </div>
      </Corpo>
    </>
  );
}

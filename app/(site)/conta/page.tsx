import type { Metadata } from "next";
import Link from "next/link";
import { botaoEscuro, Corpo, Topo } from "@/components/blocos";

export const metadata: Metadata = { title: "Área do anunciante" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Área do anunciante" />
      <Corpo>
        <div className="max-w-2xl space-y-4 text-lg">
          <p>O acesso dos anunciantes ainda não está aberto. Quem quiser anunciar pode falar com a gente pelo WhatsApp.</p>
          <Link className={botaoEscuro} href="/anuncie">Ver como anunciar</Link>
        </div>
      </Corpo>
    </>
  );
}

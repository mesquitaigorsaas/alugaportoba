import Image from "next/image";
import Link from "next/link";
import logo from "@/public/marca/logo.png";
import { categorias, destinos, FACEBOOK, INSTAGRAM, linkWhatsApp } from "@/lib/site";

const link = "inline-block py-1.5 hover:text-mar hover:underline";

export function Rodape() {
  return (
    <footer className="border-t border-tinta/10 bg-areia">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Image src={logo} alt="Aluga Porto, Litoral Sul da Bahia" className="h-auto w-48" />
          <p className="mt-4 max-w-xs">Hospedagens e turismo no Litoral Sul da Bahia. A reserva é combinada direto com o anunciante.</p>
        </div>
        <nav aria-label="Destinos">
          <h2 className="mb-2 font-semibold">Destinos</h2>
          <ul>{destinos.map((d) => <li key={d.slug}><Link className={link} href={`/${d.slug}`}>{d.nome}</Link></li>)}</ul>
          <h2 className="mt-5 mb-2 font-semibold">Guia turístico</h2>
          <ul>
            <li><Link className={link} href="/praias">Guia de praias</Link></li>
            <li><Link className={link} href="/o-que-fazer">O que fazer</Link></li>
          </ul>
        </nav>
        <nav aria-label="Tipos de hospedagem">
          <h2 className="mb-2 font-semibold">Hospedagens</h2>
          <ul>{categorias.map((c) => <li key={c.slug}><Link className={link} href={`/hospedagens?tipo=${c.slug}`}>{c.nome}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Aluga Porto">
          <h2 className="mb-2 font-semibold">Aluga Porto</h2>
          <ul>
            <li><Link className={link} href="/quem-somos">Quem somos</Link></li>
            <li><Link className={link} href="/anuncie">Anuncie aqui</Link></li>
            <li><Link className={link} href="/contato">Contato</Link></li>
            <li><a className={link} href={linkWhatsApp("Olá! Vim pelo site Aluga Porto e preciso de informações.")}>WhatsApp</a></li>
            <li><a className={link} href={INSTAGRAM}>Instagram</a></li>
            <li><a className={link} href={FACEBOOK}>Facebook</a></li>
            <li><Link className={link} href="/termos">Termos de uso</Link></li>
            <li><Link className={link} href="/privacidade">Política de privacidade</Link></li>
            <li><Link className={link} href="/creditos">Créditos das fotos</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}

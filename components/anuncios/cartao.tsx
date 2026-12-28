import Image from "next/image";
import Link from "next/link";
import { enderecoDaFoto, linkDoAnuncio, ordenarFotos, textoDoPreco, type Cartao } from "@/lib/anuncios";

export function CartaoDaHospedagem({ a, exemplo = false }: { a: Cartao; exemplo?: boolean }) {
  const capa = ordenarFotos(a.accommodation_images)[0];
  return (
    <li>
      <Link href={linkDoAnuncio(a)} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-tinta/15 bg-white">
        <div className="relative aspect-4/3 overflow-hidden bg-mar-claro">
          {capa && <Image src={enderecoDaFoto(capa.image_url)} alt={capa.alt_text ?? `Foto de ${a.title}`} fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" />}
          {exemplo && <span className="absolute top-3 left-3 rounded-lg bg-sol px-3 py-1 font-bold">Anúncio de exemplo</span>}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p>{a.destinations.name}, {a.accommodation_categories.name}</p>
          <h3 className="mt-1 text-2xl leading-tight font-bold break-words">{a.title}</h3>
          {a.guest_capacity && <p className="mt-2">Até {a.guest_capacity} {a.guest_capacity === 1 ? "hóspede" : "hóspedes"}</p>}
          <p className="mt-auto pt-4 text-lg font-semibold">{textoDoPreco(a)}</p>
          <span className="mt-3 font-semibold text-mar group-hover:underline">{exemplo ? "Ver exemplo" : "Ver hospedagem"}</span>
        </div>
      </Link>
    </li>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import { Corpo, Topo } from "@/components/blocos";
import { fotos, type Foto } from "@/lib/fotos";

export const metadata: Metadata = { title: "Créditos das fotos" };

const link = "font-semibold text-mar underline";

export default function Creditos() {
  return (
    <>
      <Topo titulo="Créditos das fotos">
        <p>As fotos foram redimensionadas, convertidas e recortadas para o site. As de licença CC BY-SA seguem sob a mesma licença.</p>
      </Topo>
      <Corpo>
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values<Foto>(fotos).map((f) => (
            <li key={f.origem}>
              <Image src={f.src} alt="" sizes="(min-width: 1024px) 33vw, 100vw" className="aspect-[3/2] w-full rounded-2xl object-cover" />
              <h2 className="mt-3 text-lg font-semibold">{f.alt}</h2>
              <p>
                {f.autor}. {f.licencaUrl ? <a className={link} href={f.licencaUrl}>{f.licenca}</a> : f.licenca}. <a className={link} href={f.origem}>Ver original</a>
              </p>
            </li>
          ))}
        </ul>
      </Corpo>
    </>
  );
}

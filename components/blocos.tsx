import Link from "next/link";
import { fotos, type Foto } from "@/lib/fotos";
import { destinos } from "@/lib/site";
import { FotoDoSite } from "./foto-do-site";
import { Seta } from "./icones";
import { ResumoDoDestino } from "./resumo-destino";

export const botao = "inline-flex min-h-13 items-center justify-center gap-2 rounded-xl px-6 py-3 text-center font-semibold transition-colors";
export const botaoEscuro = `${botao} bg-tinta text-white hover:bg-mar`;
export const botaoSol = `${botao} bg-sol text-tinta hover:bg-white`;
export const botaoLinha = `${botao} border-2 border-tinta hover:bg-tinta hover:text-white`;
export const botaoClaro = `${botao} border-2 border-white text-white hover:bg-white hover:text-tinta`;

/** O mascote só aparece na capa com foto: à direita no computador, abaixo do texto no celular. */
export function Topo({ titulo, foto, mascote, children }: { titulo: string; foto?: Foto; mascote?: React.ReactNode; children?: React.ReactNode }) {
  if (!foto) {
    return (
      <div className="bg-mar-claro">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-3xl text-4xl leading-tight font-bold sm:text-5xl">{titulo}</h1>
          {children && <div className="mt-4 max-w-2xl text-lg">{children}</div>}
        </div>
      </div>
    );
  }
  return (
    <div className="relative isolate overflow-hidden bg-tinta text-white">
      <FotoDoSite foto={foto} primeira className="-z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-tinta via-tinta/70 to-tinta/25 sm:bg-linear-to-r sm:from-tinta/95 sm:via-tinta/65 sm:to-transparent" />
      <div className="relative mx-auto flex min-h-88 max-w-6xl flex-col justify-end px-4 pt-24 pb-10 sm:min-h-112 sm:px-6 sm:pb-14">
        <h1 className="max-w-2xl text-4xl leading-[1.05] font-bold sm:text-6xl">{titulo}</h1>
        {children && <div className="mt-4 max-w-xl text-lg sm:text-xl">{children}</div>}
        {mascote}
      </div>
    </div>
  );
}

export function Corpo({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">{children}</div>;
}

const larguras = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-5", "lg:col-span-7"];

export function CartoesDestinos() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
      {destinos.map((d, i) => (
        <li key={d.slug} className={larguras[i]}>
          <Link href={`/${d.slug}`} className="group relative isolate flex h-72 flex-col justify-end overflow-hidden rounded-3xl bg-tinta p-5 text-white sm:h-80 sm:p-7">
            <FotoDoSite foto={fotos[d.slug]} alt={fotos[d.slug].alt} className="-z-10 object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" />
            <span className="absolute inset-0 -z-10 bg-linear-to-t from-tinta via-tinta/60 via-50% to-transparent to-85%" />
            <h3 className="text-3xl font-bold sm:text-4xl">{d.nome}</h3>
            <p className="mt-1 max-w-sm"><ResumoDoDestino slug={d.slug} padrao={d.resumo} /></p>
            <span className="mt-3 inline-flex items-center gap-2 font-semibold text-sol group-hover:underline">Conhecer o destino <Seta /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

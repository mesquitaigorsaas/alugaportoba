import Link from "next/link";
import { destinos } from "@/lib/site";
import { CenaDestino } from "./ilustracoes";

export const botao = "inline-flex min-h-12 items-center justify-center rounded-lg px-6 py-3 font-semibold";
export const botaoEscuro = `${botao} bg-tinta text-white hover:bg-mar`;
export const botaoSol = `${botao} bg-sol text-tinta hover:bg-tinta hover:text-white`;
export const botaoLinha = `${botao} border-2 border-tinta hover:bg-tinta hover:text-white`;

export function Topo({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <div className="bg-mar-claro">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="max-w-3xl text-4xl leading-tight font-bold sm:text-5xl">{titulo}</h1>
        {children && <div className="mt-4 max-w-2xl text-lg">{children}</div>}
      </div>
    </div>
  );
}

export function Corpo({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">{children}</div>;
}

export function CartoesDestinos() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {destinos.map((d) => (
        <li key={d.slug}>
          <Link href={`/${d.slug}`} className="group block h-full overflow-hidden rounded-2xl border border-tinta/15 bg-white hover:border-mar">
            <CenaDestino slug={d.slug} className="aspect-[4/3] w-full" />
            <div className="p-4">
              <h3 className="text-xl font-semibold group-hover:underline">{d.nome}</h3>
              <p className="mt-1">{d.resumo}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

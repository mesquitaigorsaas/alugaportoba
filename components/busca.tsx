"use client";

import { useRouter } from "next/navigation";
import { categorias, destinos } from "@/lib/site";

const campo = "mt-1 h-12 w-full rounded-lg border border-tinta/40 bg-white px-3 text-base";

export function Busca({ destino = "", tipo = "" }: { destino?: string; tipo?: string }) {
  const router = useRouter();

  function buscar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const filtros = new URLSearchParams();
    for (const nome of ["destino", "tipo"]) {
      const valor = dados.get(nome);
      if (typeof valor === "string" && valor) filtros.set(nome, valor);
    }
    const texto = filtros.toString();
    router.push(texto ? `/hospedagens?${texto}` : "/hospedagens");
  }

  return (
    <form onSubmit={buscar} className="grid gap-4 rounded-2xl bg-white p-4 shadow-[0_8px_30px_rgb(23_57_63/0.16)] sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-5">
      <label className="font-semibold">
        Destino
        <select name="destino" defaultValue={destino} className={campo}>
          <option value="">Todos os destinos</option>
          {destinos.map((d) => <option key={d.slug} value={d.slug}>{d.nome}</option>)}
        </select>
      </label>
      <label className="font-semibold">
        Tipo de hospedagem
        <select name="tipo" defaultValue={tipo} className={campo}>
          <option value="">Todos os tipos</option>
          {categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
        </select>
      </label>
      <button type="submit" className="h-12 rounded-lg bg-tinta px-8 font-semibold text-white hover:bg-mar">Buscar</button>
    </form>
  );
}

"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { enderecoDaFoto, ordenarFotos, type Foto } from "@/lib/anuncios";

export function Galeria({ titulo, fotos }: { titulo: string; fotos: Foto[] }) {
  const lista = ordenarFotos(fotos);
  const janela = useRef<HTMLDialogElement>(null);
  const [atual, setAtual] = useState(0);
  if (lista.length === 0) return null;

  const alt = (i: number) => lista[i].alt_text || `${titulo}, foto ${i + 1} de ${lista.length}`;
  const andar = (passo: number) => setAtual((i) => (i + passo + lista.length) % lista.length);
  const abrir = (i: number) => {
    setAtual(i);
    janela.current?.showModal();
  };
  const botao = "flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-white px-4 font-semibold text-tinta";

  // Com 8 fotos ou mais, todas do mesmo tamanho; de 5 a 7, a capa vale por quatro.
  const visiveis = lista.length >= 8 ? 8 : Math.min(lista.length, 5);
  const comCapa = visiveis === 5;
  const colunas = ["max-w-3xl", "grid-cols-2", "grid-cols-2 sm:grid-cols-3"][visiveis - 1] ?? "grid-cols-2 sm:grid-cols-4";

  return (
    <>
      <ul className={`grid gap-2 overflow-hidden rounded-3xl sm:gap-3 ${colunas}`}>
        {lista.slice(0, visiveis).map((f, i) => (
          <li key={f.id} className={`aspect-3/2 ${i > 0 ? "" : comCapa ? "col-span-2 sm:row-span-2 sm:aspect-auto" : visiveis % 2 ? "max-sm:col-span-2" : ""}`}>
            <button type="button" onClick={() => abrir(i)} aria-label={`Ampliar ${alt(i)}`} className="relative block size-full bg-mar-claro">
              <Image src={enderecoDaFoto(f.image_url)} alt="" fill priority={i === 0} sizes="(min-width: 640px) 36rem, 100vw" className="object-cover" />
              {i === visiveis - 1 && lista.length > visiveis && <span className="absolute inset-0 flex items-center justify-center bg-tinta/70 text-xl font-bold text-white">+{lista.length - visiveis}</span>}
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={janela}
        aria-label={`Fotos de ${titulo}`}
        onKeyDown={(e) => { if (e.key === "ArrowRight") andar(1); if (e.key === "ArrowLeft") andar(-1); }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-tinta text-white"
      >
        <div className="flex h-full flex-col gap-3 p-3 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <p aria-live="polite">{atual + 1} de {lista.length}</p>
            <button type="button" onClick={() => janela.current?.close()} className={botao}>Fechar</button>
          </div>
          <div className="relative min-h-0 flex-1">
            <Image src={enderecoDaFoto(lista[atual].image_url)} alt={alt(atual)} fill sizes="100vw" className="object-contain" />
          </div>
          {lista.length > 1 && (
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => andar(-1)} className={botao}>Anterior</button>
              <button type="button" onClick={() => andar(1)} className={botao}>Próxima</button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}

"use client";

import { useState } from "react";

export const PRECO_MAXIMO = 5000;
const PASSO = 50;
const reais = (n: number) => `R$ ${n.toLocaleString("pt-BR")}`;

/** Lê o valor do endereço da página. Fora da faixa, usa o padrão. */
export function lerFaixa(texto: string | null, padrao: number) {
  const n = texto ? Number(texto) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= PRECO_MAXIMO ? n : padrao;
}

export function FaixaPreco({ min, max }: { min: number; max: number }) {
  const [de, setDe] = useState(Math.min(min, max));
  const [ate, setAte] = useState(Math.max(min, max));
  const pct = (n: number) => (n / PRECO_MAXIMO) * 100;

  return (
    <fieldset>
      <legend className="font-semibold">Preço da diária</legend>
      <div className="mt-1 flex h-13 flex-col justify-center rounded-xl border border-tinta/40 bg-white px-4">
        <div className="flex justify-between text-sm font-semibold" aria-hidden="true"><span>{reais(de)}</span><span>{reais(ate)}</span></div>
        <div className="faixa-preco relative h-6">
          <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-tinta/15" />
          <span className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-mar" style={{ left: `${pct(de)}%`, right: `${100 - pct(ate)}%` }} />
          <input type="range" name="min" aria-label="Preço mínimo" aria-valuetext={reais(de)} min={0} max={PRECO_MAXIMO} step={PASSO} value={de}
            onChange={(e) => setDe(Math.min(Number(e.target.value), ate - PASSO))} className={de > PRECO_MAXIMO / 2 ? "z-20" : "z-10"} />
          <input type="range" name="max" aria-label="Preço máximo" aria-valuetext={reais(ate)} min={0} max={PRECO_MAXIMO} step={PASSO} value={ate}
            onChange={(e) => setAte(Math.max(Number(e.target.value), de + PASSO))} className="z-15" />
        </div>
      </div>
    </fieldset>
  );
}

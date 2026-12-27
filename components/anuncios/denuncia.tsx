"use client";

import { useState } from "react";
import { motivosDenuncia } from "@/lib/anuncios";
import { supabase } from "@/lib/supabase";
import { Aviso, Campo, Enviar } from "../conta/comum";

const caixa = "mt-1.5 block min-h-12 w-full rounded-lg border border-tinta/40 bg-white px-4 text-lg font-normal";

export function Denuncia({ anuncio }: { anuncio: string }) {
  const [estado, setEstado] = useState<"" | "enviando" | "enviada" | "erro">("");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setEstado("enviando");
    const { error } = await supabase!.rpc("report_listing", {
      listing: anuncio,
      reason: String(dados.get("motivo")),
      description: String(dados.get("descricao")).trim(),
      contact: String(dados.get("contato") ?? "").trim(),
    });
    setEstado(error ? "erro" : "enviada");
  }

  return (
    <details className="max-w-2xl border-t border-tinta/20 pt-6 text-lg">
      <summary className="min-h-11 cursor-pointer font-semibold underline">Denunciar este anúncio</summary>
      {estado === "enviada" ? <Aviso tipo="ok">Denúncia enviada. A equipe do Aluga Porto vai conferir.</Aviso> : (
        <form method="post" onSubmit={enviar} className="mt-4 space-y-5">
          <label className="block font-semibold">
            Motivo
            <select name="motivo" required className={caixa}>
              {Object.entries(motivosDenuncia).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
            </select>
          </label>
          <label className="block font-semibold">
            O que aconteceu?
            <textarea name="descricao" required minLength={10} maxLength={2000} rows={4} className={`${caixa} py-3`} />
          </label>
          <Campo rotulo="Seu e-mail ou telefone (opcional)" name="contato" maxLength={254} ajuda="Só a equipe vê. Usamos se for preciso falar com você." />
          {estado === "erro" && <Aviso tipo="erro">Não conseguimos enviar agora. Tente de novo mais tarde.</Aviso>}
          <Enviar enviando={estado === "enviando"}>Enviar denúncia</Enviar>
        </form>
      )}
    </details>
  );
}

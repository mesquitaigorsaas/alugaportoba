"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { enderecoDaFoto, MAX_FOTOS, ordenarFotos, prepararFoto, type Foto } from "@/lib/anuncios";
import { CAMPOS_ASSINATURA, vigente, type Assinatura } from "@/lib/assinaturas";
import { supabase } from "@/lib/supabase";
import { Aviso, linkTexto } from "../conta/comum";

export function Fotos({ anuncio, fotos, aoMudar }: { anuncio: string; fotos: Foto[]; aoMudar: () => Promise<void> }) {
  const [ocupado, setOcupado] = useState("");
  const [erro, setErro] = useState("");
  const [limite, setLimite] = useState(MAX_FOTOS);
  const [plano, setPlano] = useState("");
  const lista = ordenarFotos(fotos);

  useEffect(() => {
    let ativo = true;
    supabase!.from("accommodations").select(`advertisers(subscriptions(${CAMPOS_ASSINATURA}))`).eq("id", anuncio)
      .maybeSingle<{ advertisers: { subscriptions: Assinatura[] } | null }>()
      .then(({ data }) => {
        const atual = vigente(data?.advertisers?.subscriptions ?? []);
        if (!ativo || !atual?.plans) return;
        setLimite(Math.min(MAX_FOTOS, atual.plans.image_limit ?? MAX_FOTOS));
        setPlano(atual.plans.name);
      });
    return () => { ativo = false; };
  }, [anuncio]);

  const pasta = supabase!.storage.from("anuncios");

  async function enviar(e: React.ChangeEvent<HTMLInputElement>) {
    const campo = e.currentTarget;
    const arquivos = [...(campo.files ?? [])];
    const vagas = Math.max(0, limite - lista.length);
    const falhas: string[] = [];
    let ordem = Math.max(0, ...lista.map((f) => f.display_order));
    setErro("");
    for (const [i, original] of arquivos.slice(0, vagas).entries()) {
      setOcupado(`Enviando foto ${i + 1} de ${Math.min(arquivos.length, vagas)}…`);
      try {
        const { arquivo, extensao } = await prepararFoto(original);
        const caminho = `${anuncio}/${crypto.randomUUID()}.${extensao}`;
        const envio = await pasta.upload(caminho, arquivo, { contentType: arquivo.type, cacheControl: "31536000" });
        if (envio.error) throw envio.error;
        const { error } = await supabase!.from("accommodation_images")
          .insert({ accommodation_id: anuncio, image_url: caminho, display_order: ++ordem });
        if (error) {
          await pasta.remove([caminho]);
          throw error;
        }
      } catch {
        falhas.push(original.name);
      }
    }
    campo.value = "";
    await aoMudar();
    setOcupado("");
    const avisos = [
      falhas.length > 0 && `Não conseguimos enviar: ${falhas.join(", ")}. Use fotos JPG, PNG ou WebP.`,
      arquivos.length > vagas && `O limite é de ${limite} fotos. As que passaram do limite não foram enviadas.`,
    ].filter(Boolean);
    setErro(avisos.join(" "));
  }

  async function mudar(acao: () => Promise<boolean>) {
    setErro("");
    setOcupado("Salvando…");
    const certo = await acao();
    await aoMudar();
    setOcupado("");
    if (!certo) setErro("Não conseguimos mudar a foto. Tente de novo.");
  }

  const usarComoCapa = (f: Foto) => mudar(async () => {
    const { data, error } = await supabase!.from("accommodation_images")
      .update({ display_order: lista[0].display_order - 1 }).eq("id", f.id).select("id");
    return !error && data.length === 1;
  });

  const apagar = (f: Foto) => mudar(async () => {
    const { data, error } = await supabase!.from("accommodation_images").delete().eq("id", f.id).select("id");
    if (error || data.length !== 1) return false;
    await pasta.remove([f.image_url]);
    return true;
  });

  return (
    <section>
      <h2 className="text-2xl font-semibold">Fotos</h2>
      <p className="mt-2 text-lg">Até {limite} fotos{plano ? ` no plano ${plano}` : ", conforme o plano"}. A primeira é a capa. Use só fotos que você tem o direito de publicar.</p>
      {erro && <div className="mt-4"><Aviso tipo="erro">{erro}</Aviso></div>}
      {plano && lista.length > limite && <div className="mt-4"><Aviso tipo="erro">O plano {plano} aceita {limite} fotos. Apague {lista.length - limite} para o anúncio poder ser publicado.</Aviso></div>}
      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {lista.map((f, i) => (
          <li key={f.id}>
            <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-mar-claro">
              <Image src={enderecoDaFoto(f.image_url)} alt={`Foto ${i + 1}`} fill sizes="(min-width: 640px) 14rem, 50vw" className="object-cover" />
              {i === 0 && <span className="absolute top-2 left-2 rounded-md bg-sol px-2 py-0.5 text-sm font-semibold">Capa</span>}
            </div>
            <div className="flex flex-wrap gap-x-4">
              {i > 0 && <button type="button" disabled={Boolean(ocupado)} onClick={() => usarComoCapa(f)} className={`${linkTexto} min-h-11`}>Usar como capa</button>}
              <button type="button" disabled={Boolean(ocupado)} onClick={() => window.confirm("Apagar esta foto?") && apagar(f)} className="min-h-11 font-semibold text-red-700 underline">Apagar</button>
            </div>
          </li>
        ))}
      </ul>
      {lista.length < limite && (
        <label className="mt-5 block text-lg font-semibold">
          Adicionar fotos
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={Boolean(ocupado)} onChange={enviar}
            className="mt-2 block w-full rounded-xl border-2 border-dashed border-tinta/40 p-4 text-base font-normal file:mr-4 file:min-h-11 file:rounded-lg file:border-0 file:bg-tinta file:px-4 file:font-semibold file:text-white" />
        </label>
      )}
      <p role="status" className="mt-2 min-h-7">{ocupado}</p>
    </section>
  );
}

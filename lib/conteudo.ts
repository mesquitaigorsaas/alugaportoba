import { cache } from "react";
import { CAMPOS_ANUNCIO, type Anuncio } from "./anuncios";
import { guia, type Ficha, type Tipo } from "./guia";
import { supabase } from "./supabase";

// Lido uma vez, quando o site é montado. Só o que o público já pode ver.
function banco() {
  if (!supabase) throw new Error("Para montar o site, informe NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_KEY.");
  return supabase;
}

export const fichasPublicadas = cache(async (tipo: Tipo) => {
  const { data, error } = await banco().from(guia[tipo].tabela).select(guia[tipo].campos)
    .eq("status", "published").order("display_order").order("name").overrideTypes<Ficha[], { merge: false }>();
  if (error || !data.length) throw new Error(`O guia não respondeu (${tipo}): ${error?.message ?? "vazio"}`);
  return data;
});

export const anunciosPublicados = cache(async () => {
  const { data, error } = await banco().from("accommodations").select(CAMPOS_ANUNCIO)
    .eq("status", "published").order("title").overrideTypes<Anuncio[], { merge: false }>();
  if (error) throw new Error(`Os anúncios não responderam: ${error.message}`);
  return data;
});

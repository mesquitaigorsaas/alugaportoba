import type { StaticImageData } from "next/image";
import { fotos } from "./fotos";
import { supabase } from "./supabase";

export type Tipo = "praias" | "atracoes";
export type FotoGuia = { id: string; image_url: string; alt_text: string; credit: string; display_order: number };
export type Ficha = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  location: string | null;
  source: string | null;
  reviewed_at: string | null;
  status: "draft" | "published" | "archived";
  display_order: number;
  destination_id: string;
  destinations: { name: string; slug: string };
  fotos: FotoGuia[];
  // Só nas praias
  how_to_get_there?: string | null;
  characteristics?: string | null;
  tips?: string | null;
  // Só nas atrações
  visiting_info?: string | null;
  category_id?: string;
  tourism_categories?: { name: string; slug: string };
};

const comuns = "id, name, slug, description, location, source, reviewed_at, status, display_order, destination_id, destinations!inner(name, slug, display_order)";
const foto = "(id, image_url, alt_text, credit, display_order)";

export const guia = {
  praias: {
    tabela: "beaches", tabelaFotos: "beach_images", vinculo: "beach_id", base: "/praias", um: "praia", varios: "praias",
    campos: `${comuns}, how_to_get_there, characteristics, tips, fotos:beach_images${foto}`,
  },
  atracoes: {
    tabela: "attractions", tabelaFotos: "attraction_images", vinculo: "attraction_id", base: "/o-que-fazer", um: "atração", varios: "atrações",
    campos: `${comuns}, visiting_info, category_id, tourism_categories!inner(name, slug), fotos:attraction_images${foto}`,
  },
} as const;

/** Textos de cada ficha, na ordem em que aparecem na página e no formulário. */
export const textos: Record<Tipo, { campo: "how_to_get_there" | "characteristics" | "tips" | "location" | "visiting_info"; nome: string }[]> = {
  praias: [
    { campo: "how_to_get_there", nome: "Como chegar" },
    { campo: "characteristics", nome: "Estrutura" },
    { campo: "tips", nome: "Dica" },
  ],
  atracoes: [
    { campo: "location", nome: "Onde fica" },
    { campo: "visiting_info", nome: "Para visitar" },
  ],
};

export const linkDaFicha = (tipo: Tipo, f: Pick<Ficha, "slug" | "destinations">) => `${guia[tipo].base}/ver?p=${f.destinations.slug}/${f.slug}`;

// Fotos com licença livre que já estão no site, usadas enquanto a ficha não tem foto própria.
const doSite: Record<string, { src: StaticImageData; alt: string; autor: string }> = {
  "praias/trancoso/espelho": fotos.espelho,
  "praias/trancoso/coqueiros": fotos.coqueiros,
  "atracoes/trancoso/quadrado": fotos.trancoso,
  "atracoes/porto-seguro/centro-historico": fotos["porto-seguro"],
};

export const enderecoDaFotoGuia = (caminho: string) => supabase!.storage.from("turismo").getPublicUrl(caminho).data.publicUrl;

export function fotosDaFicha(tipo: Tipo, f: Ficha): { src: string | StaticImageData; alt: string; credito: string }[] {
  if (f.fotos.length) {
    return [...f.fotos].sort((a, b) => a.display_order - b.display_order)
      .map((x) => ({ src: enderecoDaFotoGuia(x.image_url), alt: x.alt_text, credito: x.credit }));
  }
  const reserva = doSite[`${tipo}/${f.destinations.slug}/${f.slug}`];
  return reserva ? [{ src: reserva.src, alt: reserva.alt, credito: reserva.autor }] : [];
}

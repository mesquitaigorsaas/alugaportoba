import type { StaticImageData } from "next/image";
import { fotos, type Foto } from "./fotos";
import { fotosDoGuia } from "./fotos-guia";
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

/** Publicada: endereço próprio, que o Google lê. Rascunho: página que consulta o banco na hora. */
export const linkDaFicha = (tipo: Tipo, f: Pick<Ficha, "slug" | "destinations"> & { status?: Ficha["status"] }) =>
  f.status && f.status !== "published" ? `${guia[tipo].base}/ver?p=${f.destinations.slug}/${f.slug}` : `${guia[tipo].base}/${f.destinations.slug}/${f.slug}/`;

export const arquivoDoGuia = (nome: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/fotos/guia/${nome}.webp`;

// Fichas que usam uma foto já presente em outras páginas do site.
const doSite: Record<string, Foto> = {
  "praias/trancoso/espelho": fotos.espelho,
  "praias/trancoso/coqueiros": fotos.coqueiros,
  "atracoes/trancoso/quadrado": fotos.trancoso,
  "atracoes/porto-seguro/centro-historico": fotos["porto-seguro"],
};

export const enderecoDaFotoGuia = (caminho: string) => supabase!.storage.from("turismo").getPublicUrl(caminho).data.publicUrl;

type FotoNaTela = {
  src: string | StaticImageData;
  /** Versão menor, para os cartões. */
  capa: string | StaticImageData;
  /** Versão para telas de celular, quando a foto cheia é pesada. */
  celular?: string;
  alt: string;
  credito: string;
  licenca?: string;
  licencaUrl?: string;
  emPe?: boolean;
};

export function fotosDaFicha(tipo: Tipo, f: Ficha): FotoNaTela[] {
  if (f.fotos.length) {
    return [...f.fotos].sort((a, b) => a.display_order - b.display_order).map((x) => {
      const src = enderecoDaFotoGuia(x.image_url);
      return { src, capa: src, alt: x.alt_text, credito: x.credit };
    });
  }
  const chave = `${tipo}/${f.destinations.slug}/${f.slug}`;
  const livre = fotosDoGuia[chave];
  if (livre) return [livre, ...(livre.mais ?? [])].map((x) => ({ ...x, src: arquivoDoGuia(x.arquivo), celular: arquivoDoGuia(`${x.arquivo}-m`), capa: arquivoDoGuia(`${x.arquivo}-p`), credito: x.autor }));
  const reserva = doSite[chave];
  return reserva ? [{ ...reserva, capa: reserva.src, credito: reserva.autor }] : [];
}

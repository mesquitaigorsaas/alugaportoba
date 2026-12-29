import { supabase } from "./supabase";

export type Situacao = "draft" | "pending" | "published" | "suspended" | "archived";
export type TipoPreco = "nightly" | "from" | "on_request";
export type Item = { id: string; name: string; slug: string };
export type Comodidade = Item & { kind: "amenity" | "accessibility" };
export type Foto = { id: string; image_url: string; alt_text: string | null; display_order: number };

export type Anuncio = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  address: string | null;
  guest_capacity: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  nightly_price: number | null;
  price_type: TipoPreco;
  status: Situacao;
  review_note: string | null;
  updated_at: string;
  destination_id: string;
  category_id: string;
  destinations: { name: string; slug: string };
  accommodation_categories: { name: string; slug: string };
  accommodation_images: Foto[];
  amenities: Comodidade[];
};

export type Cartao = Pick<Anuncio, "id" | "title" | "slug" | "guest_capacity" | "nightly_price" | "price_type" | "status" | "destinations" | "accommodation_categories" | "accommodation_images">;

export const CAMPOS_CARTAO =
  "id, title, slug, guest_capacity, nightly_price, price_type, status, destinations(name, slug), accommodation_categories(name, slug), accommodation_images(id, image_url, alt_text, display_order)";
export const CAMPOS_ANUNCIO =
  "id, title, slug, description, address, guest_capacity, bedrooms, bathrooms, nightly_price, price_type, status, review_note, updated_at, destination_id, category_id, destinations(name, slug), accommodation_categories(name, slug), accommodation_images(id, image_url, alt_text, display_order), amenities(id, name, slug, kind)";

export const MAX_FOTOS = 15;

export const situacoes: Record<Situacao, string> = {
  draft: "Rascunho",
  pending: "Aguardando aprovação",
  published: "Publicado",
  suspended: "Suspenso",
  archived: "Arquivado",
};

export const motivosDenuncia: Record<string, string> = {
  informacao_falsa: "Informação falsa ou desatualizada",
  fotos: "Fotos de outro lugar ou sem autorização",
  golpe: "Suspeita de golpe",
  outro: "Outro motivo",
};

export function ordenarFotos(fotos: Foto[]) {
  return [...fotos].sort((a, b) => a.display_order - b.display_order || a.id.localeCompare(b.id));
}

export function enderecoDaFoto(caminho: string) {
  // As fotos do anúncio de exemplo ficam no próprio site.
  if (caminho.startsWith("/")) return caminho;
  return supabase!.storage.from("anuncios").getPublicUrl(caminho).data.publicUrl;
}

/** Publicado: endereço próprio, que o Google lê. Nos outros casos: página que consulta o banco na hora. */
export function linkDoAnuncio(a: { slug: string; destinations: { slug: string }; status?: Situacao }) {
  if (a.status && a.status !== "published") return `/hospedagens/ver?h=${a.destinations.slug}/${a.slug}`;
  return `/hospedagens/${a.destinations.slug}/${a.slug}/`;
}

export function textoDoPreco(a: { nightly_price: number | null; price_type: TipoPreco }) {
  if (a.price_type === "on_request" || a.nightly_price === null) return "Preço sob consulta";
  const valor = Number(a.nightly_price).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return a.price_type === "from" ? `A partir de ${valor} por diária` : `${valor} por diária`;
}

/** Aceita "250", "1.250", "1.250,50" e "250.50". Devolve null se não for um preço. */
export function lerPreco(texto: string) {
  const limpo = texto.replace(/R\$|\s/g, "");
  const n = limpo.includes(",") ? limpo.replaceAll(".", "").replace(",", ".")
    : /\.\d{1,2}$/.test(limpo) ? limpo
    : limpo.replaceAll(".", "");
  return /^\d{1,8}(\.\d{1,2})?$/.test(n) && Number(n) > 0 ? Number(n) : null;
}

export function criarSlug(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 70).replace(/^-+|-+$/g, "") || "hospedagem";
}

/** Reduz a foto e tira os dados escondidos dela, como o local onde foi feita. */
export async function prepararFoto(arquivo: File) {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, 1600 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  const pincel = tela.getContext("2d")!;
  pincel.fillStyle = "#fff";
  pincel.fillRect(0, 0, tela.width, tela.height);
  pincel.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  const gerar = (tipo: string) => new Promise<Blob | null>((ok) => tela.toBlob(ok, tipo, 0.8));
  // Navegadores sem WebP devolvem PNG; nesse caso, usamos JPEG.
  let saida = await gerar("image/webp");
  if (saida?.type !== "image/webp") saida = await gerar("image/jpeg");
  if (!saida) throw new Error("foto inválida");
  return { arquivo: saida, extensao: saida.type === "image/webp" ? "webp" : "jpg" };
}

import { fotos } from "./fotos";
import type { Anuncio } from "./anuncios";
import { destinos, gruposDeItens } from "./site";

// Anúncio de exemplo, igual nos 4 destinos. Fica só no site, fora do banco,
// e aparece sempre com o aviso de que a hospedagem não existe.
export const SLUG_EXEMPLO = "anuncio-de-exemplo";

const itens = ["internet", "piscina", "tv", "ar-condicionado", "geladeira-frigobar", "cafe-da-manha", "proximo-a-praia", "rampa-de-acesso"];
const imagens = [
  [fotos.coqueiros.src.src, "Foto ilustrativa: praia com coqueiros vista do alto"],
  [fotos.espelho.src.src, "Foto ilustrativa: praia vista do alto"],
  [fotos.espelhoMata.src.src, "Foto ilustrativa: praia vista entre as árvores"],
];

export const exemplos: Anuncio[] = destinos.map((d) => ({
  id: `exemplo-${d.slug}`,
  title: "Pousada Exemplo",
  slug: SLUG_EXEMPLO,
  description: "Aqui o anunciante conta como é a hospedagem: os quartos, a área externa, o café da manhã e o que tem por perto.\n\nTambém pode informar os horários de entrada e saída, as regras da casa e se aceita crianças e animais.",
  address: null,
  guest_capacity: 4,
  bedrooms: 2,
  bathrooms: 1,
  nightly_price: 250,
  price_type: "from",
  status: "published",
  review_note: null,
  updated_at: "",
  destination_id: "",
  category_id: "",
  destinations: { name: d.nome, slug: d.slug },
  accommodation_categories: { name: "Pousada", slug: "pousada" },
  accommodation_images: imagens.map(([image_url, alt_text], i) => ({ id: `exemplo-${i}`, image_url, alt_text, display_order: i })),
  amenities: gruposDeItens.flatMap((g) => g.itens.filter((i) => itens.includes(i.slug)).map((i) => ({ id: i.slug, name: i.nome, slug: i.slug, kind: g.tipo }))),
}));

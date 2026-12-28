import { fotosDoExemplo } from "./fotos";
import type { Anuncio } from "./anuncios";
import { destinos, gruposDeItens } from "./site";

// Anúncio de exemplo, igual nos 4 destinos. Fica só no site, fora do banco,
// e aparece sempre com o aviso de que a hospedagem não existe.
export const SLUG_EXEMPLO = "anuncio-de-exemplo";

const itens = ["internet", "piscina", "tv", "ar-condicionado", "geladeira-frigobar", "cafe-da-manha", "proximo-a-praia", "rampa-de-acesso"];

const descricao = [
  "Acorde sem pressa, tome um café da manhã caprichado e passe o dia entre a piscina e a praia. Na Pousada Exemplo, casais, famílias e amigos encontram sossego, sombra de coqueiro e tempo para aproveitar a Bahia.",
  "Quartos para descansar de verdade\nDois quartos para até 4 hóspedes, com cama de casal, ar-condicionado, TV, frigobar e varanda. Roupa de cama e toalhas já estão incluídas.",
  "Piscina e jardim\nEspreguiçadeira, guarda-sol e uma rede esperando por você no fim da tarde.",
  "Café da manhã incluído\nFrutas, pães, bolos, sucos e café todos os dias, das 7h30 às 10h. Você não paga nada a mais.",
  "Entrada e saída\nChegue a partir das 14h e saia até as 12h. Precisa de outro horário? É só combinar.",
  "Bom saber\nInternet sem fio em todos os ambientes e rampa na entrada. É proibido fumar nos quartos.",
].join("\n\n");

export const exemplos: Anuncio[] = destinos.map((d) => ({
  id: `exemplo-${d.slug}`,
  title: "Pousada Exemplo",
  slug: SLUG_EXEMPLO,
  description: descricao,
  address: "Centro",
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
  accommodation_images: fotosDoExemplo.map((f, i) => ({ id: `exemplo-${i}`, image_url: f.src.src, alt_text: f.alt, display_order: i })),
  amenities: gruposDeItens.flatMap((g) => g.itens.filter((i) => itens.includes(i.slug)).map((i) => ({ id: i.slug, name: i.nome, slug: i.slug, kind: g.tipo }))),
}));

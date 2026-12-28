import { fotosDoExemplo } from "./fotos";
import type { Anuncio } from "./anuncios";
import { destinos, gruposDeItens } from "./site";

// Anúncio de exemplo, igual nos 4 destinos. Fica só no site, fora do banco,
// e aparece sempre com o aviso de que a hospedagem não existe.
export const SLUG_EXEMPLO = "anuncio-de-exemplo";

const itens = ["internet", "piscina", "tv", "ar-condicionado", "geladeira-frigobar", "cafe-da-manha", "proximo-a-praia", "rampa-de-acesso"];

const descricao = [
  "Acorde sem pressa, tome um café da manhã caprichado e passe o dia entre a piscina e a praia. A Pousada Exemplo recebe casais, famílias e grupos de amigos em um ambiente tranquilo, cercado de coqueiros.",
  "Acomodação\nSão dois quartos para até 4 hóspedes, com cama de casal, ar-condicionado, TV, frigobar e varanda. Roupa de cama e toalhas estão incluídas.",
  "Área externa\nPiscina com espreguiçadeiras e guarda-sóis, jardim e uma rede para descansar no fim da tarde.",
  "Café da manhã\nServido todos os dias, das 7h30 às 10h, com frutas, pães, bolos, sucos e café. Já está incluído na diária.",
  "Entrada e saída\nEntrada a partir das 14h e saída até as 12h. Outros horários podem ser combinados.",
  "Bom saber\nHá rampa na entrada e internet sem fio em todos os ambientes. É proibido fumar nos quartos.",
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

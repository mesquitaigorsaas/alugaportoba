export const WHATSAPP = "557320007871";
export const INSTAGRAM = "https://www.instagram.com/aluga_porto/";
export const FACEBOOK = "https://www.facebook.com/alugaportoba";

export function linkWhatsApp(mensagem: string, numero = WHATSAPP) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}

export const destinos = [
  {
    slug: "porto-seguro",
    nome: "Porto Seguro",
    resumo: "O ponto de partida do litoral, com hospedagens por bairros e regiões.",
  },
  {
    slug: "arraial-dajuda",
    nome: "Arraial d’Ajuda",
    resumo: "Praias, passeios, restaurantes e pontos turísticos.",
  },
  {
    slug: "trancoso",
    nome: "Trancoso",
    resumo: "O Quadrado, as praias e os passeios da região.",
  },
  {
    slug: "caraiva",
    nome: "Caraíva",
    resumo: "Praias, rio e informações de como chegar e circular.",
  },
] as const;

export type Destino = (typeof destinos)[number];

/** Localidades do filtro, as mesmas do site anterior. Só as quatro de cima têm página própria. */
export const localidades = [
  { slug: "arraial-dajuda", nome: "Arraial d’Ajuda" },
  { slug: "caraiva", nome: "Caraíva" },
  { slug: "coroa-vermelha", nome: "Coroa Vermelha" },
  { slug: "mogiquicaba", nome: "Mogiquiçaba" },
  { slug: "mutari", nome: "Mutari" },
  { slug: "porto-seguro", nome: "Porto Seguro" },
  { slug: "santa-cruz-cabralia", nome: "Santa Cruz Cabrália" },
  { slug: "santo-andre", nome: "Santo André" },
  { slug: "santo-antonio", nome: "Santo Antônio" },
  { slug: "trancoso", nome: "Trancoso" },
] as const;

export const categorias = [
  { slug: "casa", nome: "Casa" },
  { slug: "quarto", nome: "Quarto" },
  { slug: "pousada", nome: "Pousada" },
  { slug: "hotel", nome: "Hotel" },
  { slug: "resort", nome: "Resort" },
  { slug: "residencial", nome: "Residencial" },
] as const;

export const menu = [
  { href: "/hospedagens", nome: "Hospedagens" },
  { href: "/#destinos", nome: "Destinos" },
  { href: "/praias", nome: "Guia de praias" },
  { href: "/o-que-fazer", nome: "O que fazer" },
] as const;

export const WHATSAPP = "557320007871";
export const RESPONSAVEL = "Igor Mesquita";
export const EMAIL = "alugaportoba@gmail.com";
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

export const categorias = [
  { slug: "casa", nome: "Casa" },
  { slug: "quarto", nome: "Quarto" },
  { slug: "pousada", nome: "Pousada" },
  { slug: "hotel", nome: "Hotel" },
  { slug: "resort", nome: "Resort" },
  { slug: "residencial", nome: "Residencial" },
] as const;

/** Os mesmos itens e identificadores da tabela amenities. */
export const gruposDeItens = [
  {
    tipo: "amenity",
    nome: "Comodidades e itens",
    itens: [
      { slug: "aceita-pet", nome: "Aceita pet" },
      { slug: "garagem", nome: "Garagem" },
      { slug: "internet", nome: "Internet" },
      { slug: "piscina", nome: "Piscina" },
      { slug: "tv", nome: "TV" },
      { slug: "ar-condicionado", nome: "Ar condicionado" },
      { slug: "ventilador", nome: "Ventilador" },
      { slug: "cozinha-alimentacao", nome: "Cozinha/Alimentação" },
      { slug: "geladeira-frigobar", nome: "Geladeira/Frigobar" },
      { slug: "cafe-da-manha", nome: "Café da manhã" },
      { slug: "churrasqueira", nome: "Churrasqueira" },
      { slug: "vista-para-o-mar", nome: "Vista para o mar" },
      { slug: "proximo-a-praia", nome: "Próximo à praia" },
    ],
  },
  {
    tipo: "accessibility",
    nome: "Acessibilidade",
    itens: [
      { slug: "rampa-de-acesso", nome: "Rampa de acesso" },
      { slug: "banheiro-adaptado", nome: "Banheiro adaptado" },
      { slug: "quarto-adaptado", nome: "Quarto adaptado" },
      { slug: "elevador", nome: "Elevador" },
      { slug: "vaga-especial", nome: "Vaga especial" },
    ],
  },
] as const;

export const menu = [
  { href: "/hospedagens", nome: "Hospedagens" },
  { href: "/#destinos", nome: "Destinos" },
  { href: "/#planos", nome: "Planos" },
  { href: "/praias", nome: "Guia de praias" },
  { href: "/o-que-fazer", nome: "O que fazer" },
] as const;

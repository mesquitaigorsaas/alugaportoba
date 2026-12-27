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

export const categorias = [
  { slug: "pousadas", nome: "Pousadas" },
  { slug: "hoteis", nome: "Hotéis" },
  { slug: "casas-de-temporada", nome: "Casas de temporada" },
  { slug: "apartamentos", nome: "Apartamentos" },
  { slug: "flats", nome: "Flats" },
  { slug: "chales", nome: "Chalés" },
  { slug: "resorts", nome: "Resorts" },
  { slug: "villas", nome: "Villas" },
] as const;

export const comodidades = [
  { slug: "piscina", nome: "Piscina" },
  { slug: "ar-condicionado", nome: "Ar-condicionado" },
  { slug: "wi-fi", nome: "Wi-Fi" },
  { slug: "estacionamento", nome: "Estacionamento" },
  { slug: "cafe-da-manha", nome: "Café da manhã" },
  { slug: "aceita-animais", nome: "Aceita animais" },
  { slug: "vista-para-o-mar", nome: "Vista para o mar" },
  { slug: "proximo-a-praia", nome: "Próximo à praia" },
  { slug: "cozinha", nome: "Cozinha" },
  { slug: "churrasqueira", nome: "Churrasqueira" },
] as const;

export const menu = [
  { href: "/hospedagens", nome: "Hospedagens" },
  { href: "/#destinos", nome: "Destinos" },
  { href: "/praias", nome: "Guia de praias" },
  { href: "/o-que-fazer", nome: "O que fazer" },
] as const;

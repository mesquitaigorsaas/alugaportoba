import arraial from "@/public/fotos/arraial-dajuda.webp";
import arraialP from "@/public/fotos/arraial-dajuda-p.webp";
import caraiva from "@/public/fotos/caraiva.webp";
import caraivaP from "@/public/fotos/caraiva-p.webp";
import coqueiros from "@/public/fotos/coqueiros.webp";
import coqueirosP from "@/public/fotos/coqueiros-p.webp";
import espelho from "@/public/fotos/espelho.webp";
import espelhoP from "@/public/fotos/espelho-p.webp";
import espelhoMata from "@/public/fotos/espelho-mata.webp";
import espelhoMataP from "@/public/fotos/espelho-mata-p.webp";
import exemploBanheiro from "@/public/fotos/exemplo/banheiro.webp";
import exemploCafe from "@/public/fotos/exemplo/cafe.webp";
import exemploFachada from "@/public/fotos/exemplo/fachada.webp";
import exemploPiscina from "@/public/fotos/exemplo/piscina.webp";
import exemploQuarto from "@/public/fotos/exemplo/quarto.webp";
import exemploQuarto2 from "@/public/fotos/exemplo/quarto-2.webp";
import exemploRecepcao from "@/public/fotos/exemplo/recepcao.webp";
import exemploVaranda from "@/public/fotos/exemplo/varanda.webp";
import portoSeguro from "@/public/fotos/porto-seguro.webp";
import portoSeguroP from "@/public/fotos/porto-seguro-p.webp";
import trancoso from "@/public/fotos/trancoso.webp";
import trancosoP from "@/public/fotos/trancoso-p.webp";
import type { StaticImageData } from "next/image";

export type Foto = {
  src: StaticImageData;
  /** Versão menor, para telas de celular. */
  celular?: string;
  alt: string;
  autor: string;
  licenca: string;
  licencaUrl?: string;
  origem: string;
};

const commons = "https://commons.wikimedia.org/wiki/File:";
const mtur = { autor: "Márcio Filho / MTur Destinos", licenca: "Domínio público" };

// Toda foto precisa de autor, licença e origem. Aparecem em /creditos.
export const fotos = {
  espelho: { ...mtur, src: espelho, celular: espelhoP.src, alt: "Praia do Espelho vista do alto", origem: `${commons}MARCIO_FILHO_PRAIA_DO_ESPELHO_TRANCOSO_BAHIA_(26106407367).jpg` },
  espelhoMata: { ...mtur, src: espelhoMata, celular: espelhoMataP.src, alt: "Praia do Espelho vista entre as árvores", origem: `${commons}MARCIO_FILHO_PRAIA_DO_ESPELHO_TRANCOSO_BAHIA_(40084177485).jpg` },
  coqueiros: { ...mtur, src: coqueiros, celular: coqueirosP.src, alt: "Praia dos Coqueiros, em Trancoso, vista do alto", origem: `${commons}MARCIO_FILHO_PRAIA_DOS_COQUEIROS_TRANCOSO_BAHIA_(40268094364).jpg` },
  trancoso: { ...mtur, src: trancoso, celular: trancosoP.src, alt: "Igreja e cruzeiro no Quadrado de Trancoso", origem: `${commons}MARCIO_FILHO_QUADRADO_HISTORICO_DE_TRANCOSO_TRANCOSO_BAHIA_(40084201335).jpg` },
  "porto-seguro": { src: portoSeguro, celular: portoSeguroP.src, alt: "Casario colorido da Cidade Histórica de Porto Seguro", autor: "Vilamir Azevedo", licenca: "CC BY-SA 3.0", licencaUrl: "https://creativecommons.org/licenses/by-sa/3.0/deed.pt-br", origem: `${commons}Cidade_Hist%C3%B3rica_-_Porto_Seguro-BA_-_panoramio.jpg` },
  "arraial-dajuda": { src: arraial, celular: arraialP.src, alt: "Orla de Arraial d’Ajuda vista do alto", autor: "Eiti Kimura", licenca: "CC BY-SA 2.0", licencaUrl: "https://creativecommons.org/licenses/by-sa/2.0/deed.pt-br", origem: `${commons}Arraial_d%27Ajuda_(33708602263).jpg` },
  caraiva: { src: caraiva, celular: caraivaP.src, alt: "Barcos coloridos na beira do rio em Caraíva", autor: "Vilamir Azevedo", licenca: "CC BY-SA 3.0", licencaUrl: "https://creativecommons.org/licenses/by-sa/3.0/deed.pt-br", origem: `${commons}Cara%C3%ADva-_BA_-_panoramio.jpg` },
} satisfies Record<string, Foto>;

const cc0 = { licenca: "CC0 1.0", licencaUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br" };

// Fotos ilustrativas do anúncio de exemplo, 8 como no plano Essencial. A primeira é a capa. Não são de hospedagens da região.
export const fotosDoExemplo: Foto[] = [
  { ...cc0, src: exemploFachada, alt: "Foto ilustrativa: fachada iluminada e piscina ao entardecer", autor: "Dhaval Prajapati / WordPress Photos", origem: "https://wordpress.org/photos/photo/123668439c/" },
  { ...cc0, src: exemploPiscina, alt: "Foto ilustrativa: piscina com coqueiros e guarda-sóis", autor: "Rawpixel", origem: "https://www.rawpixel.com/image/6076736/swimming-pool-hotel-resort" },
  { ...cc0, src: exemploRecepcao, alt: "Foto ilustrativa: recepção com balcão, sofás e vista para o jardim", autor: "MyStockPhotos / Flickr", origem: "https://www.flickr.com/photos/136375272@N05/46540206514" },
  { ...cc0, src: exemploQuarto, alt: "Foto ilustrativa: quarto amplo com cama de casal e sofá", autor: "Rubel Miah / WordPress Photos", origem: "https://wordpress.org/photos/photo/24689419ca/" },
  { ...cc0, src: exemploQuarto2, alt: "Foto ilustrativa: segundo quarto, com cama de casal", autor: "Pritam Sonone / WordPress Photos", origem: "https://wordpress.org/photos/photo/1276a00258/" },
  { ...cc0, src: exemploBanheiro, alt: "Foto ilustrativa: banheiro com banheira e box de vidro", autor: "Rawpixel", origem: "https://www.rawpixel.com/image/6042774/photo-image-public-domain-house-home" },
  { ...cc0, src: exemploCafe, alt: "Foto ilustrativa: mesa de café da manhã com frutas e suco", autor: "Brooke Lark / StockSnap", origem: "https://stocksnap.io/photo/food-juice-YZ2A2EWRRP" },
  { ...cc0, src: exemploVaranda, alt: "Foto ilustrativa: varanda com redes e cadeiras de balanço", autor: "Camila Rayza Mendoza Vargas / WordPress Photos", origem: "https://wordpress.org/photos/photo/9136a0796c/" },
];

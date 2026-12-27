import arraial from "@/public/fotos/arraial-dajuda.webp";
import caraiva from "@/public/fotos/caraiva.webp";
import coqueiros from "@/public/fotos/coqueiros.webp";
import espelho from "@/public/fotos/espelho.webp";
import espelhoMata from "@/public/fotos/espelho-mata.webp";
import portoSeguro from "@/public/fotos/porto-seguro.webp";
import trancoso from "@/public/fotos/trancoso.webp";
import type { StaticImageData } from "next/image";

export type Foto = {
  src: StaticImageData;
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
  espelho: { ...mtur, src: espelho, alt: "Praia do Espelho vista do alto", origem: `${commons}MARCIO_FILHO_PRAIA_DO_ESPELHO_TRANCOSO_BAHIA_(26106407367).jpg` },
  espelhoMata: { ...mtur, src: espelhoMata, alt: "Praia do Espelho vista entre as árvores", origem: `${commons}MARCIO_FILHO_PRAIA_DO_ESPELHO_TRANCOSO_BAHIA_(40084177485).jpg` },
  coqueiros: { ...mtur, src: coqueiros, alt: "Praia dos Coqueiros, em Trancoso, vista do alto", origem: `${commons}MARCIO_FILHO_PRAIA_DOS_COQUEIROS_TRANCOSO_BAHIA_(40268094364).jpg` },
  trancoso: { ...mtur, src: trancoso, alt: "Igreja e cruzeiro no Quadrado de Trancoso", origem: `${commons}MARCIO_FILHO_QUADRADO_HISTORICO_DE_TRANCOSO_TRANCOSO_BAHIA_(40084201335).jpg` },
  "porto-seguro": { src: portoSeguro, alt: "Casario colorido da Cidade Histórica de Porto Seguro", autor: "Vilamir Azevedo", licenca: "CC BY-SA 3.0", licencaUrl: "https://creativecommons.org/licenses/by-sa/3.0/deed.pt-br", origem: `${commons}Cidade_Hist%C3%B3rica_-_Porto_Seguro-BA_-_panoramio.jpg` },
  "arraial-dajuda": { src: arraial, alt: "Orla de Arraial d’Ajuda vista do alto", autor: "Eiti Kimura", licenca: "CC BY-SA 2.0", licencaUrl: "https://creativecommons.org/licenses/by-sa/2.0/deed.pt-br", origem: `${commons}Arraial_d%27Ajuda_(33708602263).jpg` },
  caraiva: { src: caraiva, alt: "Barcos coloridos na beira do rio em Caraíva", autor: "Vilamir Azevedo", licenca: "CC BY-SA 3.0", licencaUrl: "https://creativecommons.org/licenses/by-sa/3.0/deed.pt-br", origem: `${commons}Cara%C3%ADva-_BA_-_panoramio.jpg` },
} satisfies Record<string, Foto>;

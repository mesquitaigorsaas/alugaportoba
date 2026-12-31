export type FotoDoGuia = {
  /** Nome em public/fotos/guia, sem extensão. A versão menor termina em -p. */
  arquivo: string;
  alt: string;
  autor: string;
  licenca: string;
  licencaUrl?: string;
  origem: string;
  emPe?: boolean;
  /** Outras fotos da mesma ficha, depois da capa. */
  mais?: FotoDoGuia[];
};

const commons = "https://commons.wikimedia.org/wiki/File:";
const mtur = { autor: "Márcio Filho / MTur Destinos", licenca: "Domínio público" };
const by = (versao: string) => ({ licenca: `CC BY ${versao}`, licencaUrl: `https://creativecommons.org/licenses/by/${versao}/deed.pt-br` });
const bySa = (versao: string) => ({ licenca: `CC BY-SA ${versao}`, licencaUrl: `https://creativecommons.org/licenses/by-sa/${versao}/deed.pt-br` });

// Fotos de uso livre aprovadas para o guia. Aparecem enquanto a ficha não tem foto própria.
// Chave: tipo/destino/endereço da ficha.
export const fotosDoGuia: Record<string, FotoDoGuia> = {
  "praias/porto-seguro/itacimirim": { arquivo: "porto-seguro-itacimirim", alt: "Faixa de areia larga e mar calmo na Praia de Itacimirim", ...mtur, origem: `${commons}MARCIO_FILHO_PRAIA_ITACIMIRIM_PORTO_SEGURO_BAHIA_(40977238011).jpg` },
  "praias/porto-seguro/mundai": { arquivo: "porto-seguro-mundai", alt: "Praia de Mundaí vista do alto, entre a mata e o mar", ...mtur, origem: `${commons}MARCIO_FILHO_PRAIA_MUNDAI_PORTO_SEGURO_BAHIA_(40084162605).jpg` },
  "atracoes/porto-seguro/passarela-do-descobrimento": { arquivo: "porto-seguro-passarela-do-descobrimento", alt: "Casario colorido em volta da praça na Passarela do Descobrimento", autor: "Beto Quissak", ...bySa("4.0"), origem: `${commons}Passarela_do_descobrimento_-_Porto_seguro_-_Bahia.jpg` },
  "atracoes/porto-seguro/parque-nacional-do-pau-brasil": { arquivo: "porto-seguro-parque-nacional-do-pau-brasil", alt: "Quatro tiribas-grandes em um galho no Parque Nacional do Pau Brasil", autor: "Igor Camacho", ...bySa("4.0"), origem: `${commons}Tririba-grande.jpg` },
  "atracoes/porto-seguro/travessia-do-rio-buranhem": { arquivo: "porto-seguro-travessia-do-rio-buranhem", alt: "Balsa com carros e passageiros no Rio Buranhém", autor: "Vilamir Azevedo", ...bySa("3.0"), origem: `${commons}Balsa_-_Porto_Seguro_-_BA_-_panoramio.jpg` },
  "praias/arraial-dajuda/apaga-fogo": { arquivo: "arraial-dajuda-apaga-fogo", alt: "Praia do Apaga Fogo com coqueiros ao fundo", ...mtur, origem: `${commons}MARCIO_FILHO_PRAIA_DO_APAGA_FOGO_ARRAIAL_D_AJUDA_BAHIA_(26106409837).jpg` },
  "praias/arraial-dajuda/aracaipe": { arquivo: "arraial-dajuda-aracaipe", alt: "Areia e coqueiros na Praia de Araçaípe", autor: "Vilamir Azevedo", ...bySa("3.0"), origem: `${commons}Praia_Ara%C3%A7a%C3%ADpe_-_Araial_D%27ajuda_-_Porto_Seguro-BA_-_panoramio_(1).jpg` },
  "praias/arraial-dajuda/mucuge": { arquivo: "arraial-dajuda-mucuge", alt: "Barracas e banhistas na Praia do Mucugê", autor: "HVL", ...by("3.0"), origem: `${commons}Vista_da_Praia_do_Mucug%C3%AA_em_Arraial_d%27Ajuda,_Porto_Seguro_BA2.JPG` },
  "praias/arraial-dajuda/parracho": { arquivo: "arraial-dajuda-parracho", alt: "Praia do Parracho com areia e mar tranquilo", ...mtur, origem: `${commons}MARCIO_FILHO_UIKI_PARRACHO_ARRAIAL_D_AJUDA_BAHIA_(27106744128).jpg` },
  "praias/arraial-dajuda/pitinga": { arquivo: "arraial-dajuda-pitinga", alt: "Praia da Pitinga vista do alto, com mata e mar verde", autor: "Amanda Coutinho", ...by("2.0"), origem: `${commons}Pitinga_beach_(51302427823).jpg`, emPe: true },
  "atracoes/arraial-dajuda/igreja-nossa-senhora-dajuda": { arquivo: "arraial-dajuda-igreja-nossa-senhora-dajuda", alt: "Igreja Nossa Senhora d’Ajuda e a praça da frente", ...mtur, origem: `${commons}MARCIOFILHO_NOSSA_SENHORA_D%27AJUDA_ARRAIL_D%27AJUDA_BAHIA_(40268120504).jpg` },
  "atracoes/arraial-dajuda/fonte-nossa-senhora-dajuda": {
    arquivo: "arraial-dajuda-fonte", alt: "Fachada azul da Fonte Nossa Senhora d’Ajuda, com fitas nas grades", autor: "Túllio F", ...bySa("4.0"), origem: `${commons}Fonte_Nossa_Senhora_D%27Ajuda.jpg`,
    mais: [
      { arquivo: "arraial-dajuda-escadaria-da-santa", alt: "Começo da Escadaria da Santa, com a imagem de Nossa Senhora em mosaico nos degraus", autor: "Túllio F", ...bySa("4.0"), origem: `${commons}Escadaria_da_Santa_-_Porto_Seguro_-_20220626144826.jpg` },
      { arquivo: "arraial-dajuda-escadaria-da-santa-topo", alt: "Mosaico de pôr do sol e igreja nos últimos degraus da Escadaria da Santa", autor: "A Ricardino", ...bySa("4.0"), origem: `${commons}Escadaria_para_a_Igreja_de_Arraial_da_Ajuda.jpg` },
      { arquivo: "arraial-dajuda-fonte-rua", alt: "Fonte Nossa Senhora d’Ajuda e o começo da escadaria, vistos da rua", autor: "Ederporto", ...bySa("4.0"), origem: `${commons}Fonte_Nossa_Senhora_d%27Ajuda_3.jpg` },
    ],
  },
  "atracoes/arraial-dajuda/mirante-das-fitas": { arquivo: "arraial-dajuda-mirante-das-fitas", alt: "Fitas coloridas amarradas na grade do Mirante das Fitas", autor: "MPMrocha", ...bySa("4.0"), origem: `${commons}Mirante_das_Fitinhas_-_Porto_Seguro_-_20250427123916.jpg`, emPe: true },
  "atracoes/arraial-dajuda/rua-do-mucuge": { arquivo: "arraial-dajuda-rua-do-mucuge", alt: "Rua do Mucugê com calçamento de pedra e flamboyant florido", autor: "FlaviaC", ...bySa("3.0"), origem: `${commons}Rua_do_Mucug%C3%AA,_Arraial_d%27Ajuda,_Porto_Seguro,_BA.jpg`, emPe: true },
  "praias/trancoso/nativos": { arquivo: "trancoso-nativos", alt: "Praia dos Nativos com coqueiro em primeiro plano", ...mtur, origem: `${commons}MARCIO_FILHO_PRAIA_DOS_NATIVOS_TRANCOSO_BAHIA_(40977238971).jpg` },
  "praias/trancoso/itapororoca": { arquivo: "trancoso-itapororoca", alt: "Faixa de areia e mata na Praia de Itapororoca", ...mtur, origem: `${commons}MARCIO_FILHO_PRAIA_ITAPOROROCA_TRANCOSO_BAHIA_(39168709600).jpg` },
  "atracoes/trancoso/igreja-de-sao-joao-batista": { arquivo: "trancoso-igreja-de-sao-joao-batista", alt: "Igreja de São João Batista ao entardecer, no Quadrado", autor: "DlauriniJr", ...bySa("4.0"), origem: `${commons}Trancoso-Igreja_do_Quadrado.jpg` },
  "praias/caraiva/praia-de-caraiva": { arquivo: "caraiva-praia-de-caraiva", alt: "Ondas e coqueiros na Praia de Caraíva", autor: "Raul Golinelli", ...bySa("3.0"), origem: `${commons}Cara%C3%ADva_-_BA.jpg` },
  "praias/caraiva/ponta-do-corumbau": { arquivo: "caraiva-ponta-do-corumbau", alt: "Banco de areia entre as águas na Ponta do Corumbau", autor: "Vilamir Azevedo", ...bySa("3.0"), origem: `${commons}Ponta_de_Corumbau_-_Prado-BA_-_panoramio.jpg` },
  "atracoes/caraiva/vila-de-caraiva": { arquivo: "caraiva-vila-de-caraiva", alt: "Vila de Caraíva vista do outro lado do rio", autor: "Heris Luiz Cordeiro Rocha", ...bySa("3.0"), origem: `${commons}Vila_de_Cara%C3%ADva.jpg` },
  "atracoes/caraiva/encontro-do-rio-com-o-mar": { arquivo: "caraiva-encontro-do-rio-com-o-mar", alt: "Rio Caraíva encontrando o mar, visto do alto", autor: "Marcelino Dias", ...bySa("4.0"), origem: `${commons}Cara%C3%ADva,_Bahia,_Brasil.jpg` },
  "praias/porto-seguro/taperapua": { arquivo: "porto-seguro-taperapua", alt: "Areia molhada e coqueiros na Praia de Taperapuã", autor: "Amanda Coutinho", ...by("2.0"), origem: `${commons}Toa_toa_beach_-_Porto_Seguro_(50936086438).jpg` },
  "praias/porto-seguro/muta": { arquivo: "porto-seguro-muta", alt: "Cadeiras de barraca de frente para o mar na Praia do Mutá", autor: "JL MACHADO", ...bySa("3.0"), origem: `${commons}Porto_Seguro_-_State_of_Bahia,_Brazil_-_panoramio_(3).jpg` },
  "praias/arraial-dajuda/taipe": { arquivo: "arraial-dajuda-taipe", alt: "Falésia clara atrás da areia na Praia do Taípe", autor: "ronaldo canhada", ...bySa("3.0"), origem: `${commons}Porto_Seguro_-_State_of_Bahia,_Brazil_-_panoramio_(1).jpg` },
  "praias/trancoso/rio-da-barra": { arquivo: "trancoso-rio-da-barra", alt: "Coqueiro e areia na Praia do Rio da Barra", autor: "FernandoSantos", ...bySa("3.0"), origem: `${commons}Porto_Seguro_-_BA,_Brasil_-_panoramio_(5).jpg` },
  "atracoes/trancoso/rio-trancoso": { arquivo: "trancoso-rio-trancoso", alt: "Passarela de madeira no mangue do Rio Trancoso", autor: "Vilamir Azevedo", ...bySa("3.0"), origem: `${commons}Trancoso_-_Porto_Seguro-BA_-_panoramio.jpg` },
  "praias/caraiva/barra": { arquivo: "caraiva-barra", alt: "Pescador nas pedras da Praia da Barra, onde o rio chega ao mar", autor: "Otávio Nogueira", ...by("2.0"), origem: `${commons}Cara%C3%ADva-11_(54379862868).jpg` },
  "praias/caraiva/prainha": { arquivo: "caraiva-prainha", alt: "Rio e areia na Prainha, em Caraíva", autor: "Eugênio Prado", ...bySa("4.0"), origem: `${commons}Prainha_-_Caraiva_-_BA.jpg`, emPe: true },
  "praias/porto-seguro/curuipe": { arquivo: "porto-seguro-curuipe", alt: "Sol nascendo sobre o mar na Praia de Curuípe", autor: "Deborahpimenta", ...bySa("3.0"), origem: `${commons}C360_2014-01-01-06-12-28-338.jpg` },
  "praias/porto-seguro/ponta-grande": { arquivo: "porto-seguro-ponta-grande", alt: "Coqueiros e espreguiçadeiras na areia, na região da Ponta Grande", autor: "Naldo Alves", ...bySa("3.0"), origem: `${commons}Santa_Cruz_de_Cabralia_-_panoramio.jpg` },
  "praias/arraial-dajuda/pescadores": { arquivo: "arraial-dajuda-pescadores", alt: "Faixa de areia e mar calmo na Praia dos Pescadores", autor: "Chico Abelha", ...by("3.0"), origem: "https://www.youtube.com/watch?v=MHbhG3Ln1TM&t=10s" },
  "praias/trancoso/rio-verde": { arquivo: "trancoso-rio-verde", alt: "Barcos no mar perto da Praia do Rio Verde", autor: "Jfernandofc", ...bySa("4.0"), origem: `${commons}Praia_da_Raposa_-_Maranh%C3%A3o_(2).jpg` },
  "praias/trancoso/patimirim": { arquivo: "trancoso-patimirim", alt: "Batuíra na areia molhada, na região de Patimirim", autor: "Pedro Alvaro Neves", ...by("4.0"), origem: "https://www.inaturalist.org/observations/287055463" },
  "praias/trancoso/itaquena": { arquivo: "trancoso-itaquena", alt: "Coqueiral ao entardecer na região de Itaquena", autor: "Marcelino Dias", ...bySa("4.0"), origem: `${commons}Entardecer_no_Ref%C3%BAgio_do_Rio_dos_Frades.jpg` },
  "praias/caraiva/satu": { arquivo: "caraiva-satu", alt: "Areia clara, coqueiros e barcos na Praia do Satu", autor: "Amanda Kraemer", ...by("3.0"), origem: "https://www.youtube.com/watch?v=GzLBU6MWQAs&t=318s" },
  "atracoes/caraiva/reserva-pataxo-porto-do-boi": { arquivo: "caraiva-reserva-pataxo-porto-do-boi", alt: "Oca grande entre as árvores na aldeia Porto do Boi", autor: "Chico Abelha", ...by("3.0"), origem: "https://www.youtube.com/watch?v=HpBuotwl_PE&t=19s" },
  "atracoes/arraial-dajuda/eco-parque": { arquivo: "arraial-dajuda-eco-parque", alt: "Piscina onde chega a tirolesa, cercada de árvores, no Eco Parque", autor: "Erik Araujo (Jeguiando)", ...by("3.0"), origem: "https://www.youtube.com/watch?v=1WyuygBNGBA" },
};

import { enderecosDoGuia, FichaPronta, metadadosDaFicha, type Endereco } from "@/components/guia/pagina";

export const dynamicParams = false;
export const generateStaticParams = () => enderecosDoGuia("atracoes");
export const generateMetadata = (endereco: Endereco) => metadadosDaFicha("atracoes", endereco);

export default function Pagina(endereco: Endereco) {
  return <FichaPronta tipo="atracoes" endereco={endereco} />;
}

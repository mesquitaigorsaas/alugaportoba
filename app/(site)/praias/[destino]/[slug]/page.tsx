import { enderecosDoGuia, FichaPronta, metadadosDaFicha, type Endereco } from "@/components/guia/pagina";

export const dynamicParams = false;
export const generateStaticParams = () => enderecosDoGuia("praias");
export const generateMetadata = (endereco: Endereco) => metadadosDaFicha("praias", endereco);

export default function Pagina(endereco: Endereco) {
  return <FichaPronta tipo="praias" endereco={endereco} />;
}

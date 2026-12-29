import { Cabecalho } from "@/components/cabecalho";
import { Rodape } from "@/components/rodape";
import { NO_AR } from "@/lib/seo";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:p-3">
        Pular para o conteúdo
      </a>
      {!NO_AR && <p className="bg-tinta px-4 py-2 text-center text-sm text-white">Prévia do novo site, ainda em construção.</p>}
      <Cabecalho />
      <main id="conteudo" className="flex-1">{children}</main>
      <Rodape />
    </>
  );
}

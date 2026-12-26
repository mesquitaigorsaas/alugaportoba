import type { Metadata } from "next";
import Link from "next/link";
import { botaoEscuro, Corpo, Topo } from "@/components/blocos";

export const metadata: Metadata = { title: "Termos de uso" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Termos de uso" />
      <Corpo>
        <div className="max-w-2xl space-y-4 text-lg">
          <p>Os termos estão em elaboração e serão publicados antes da abertura dos cadastros.</p><p>O Aluga Porto divulga hospedagens. Preço, disponibilidade, pagamento e reserva são combinados diretamente entre visitante e anunciante.</p>
          <Link className={botaoEscuro} href="/contato">Tirar uma dúvida</Link>
        </div>
      </Corpo>
    </>
  );
}

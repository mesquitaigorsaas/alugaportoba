import type { Metadata } from "next";
import Link from "next/link";
import { botaoEscuro, Corpo, Topo } from "@/components/blocos";

export const metadata: Metadata = { title: "Termos de uso" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Termos de uso">
        <p>Minuta de 26/12/2026, usada só na fase de testes. O texto final será publicado antes da abertura do site.</p>
      </Topo>
      <Corpo>
        <div className="max-w-2xl space-y-8 text-lg">
          <section>
            <h2 className="text-2xl font-semibold">O que o Aluga Porto faz</h2>
            <p className="mt-2">O Aluga Porto divulga hospedagens. Preço, disponibilidade, pagamento e reserva são combinados diretamente entre visitante e anunciante.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Conta de anunciante</h2>
            <p className="mt-2">Quem cria a conta informa dados verdadeiros, mantém o contato atualizado e guarda a própria senha.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Anúncios</h2>
            <p className="mt-2">Todo anúncio é conferido antes de ser publicado. O anunciante só pode anunciar hospedagens que tem autorização para oferecer e usar fotos que tem direito de usar.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Suspensão</h2>
            <p className="mt-2">A conta ou o anúncio pode ser suspenso em caso de informação falsa ou de uso indevido.</p>
          </section>
          <Link className={botaoEscuro} href="/contato">Tirar uma dúvida</Link>
        </div>
      </Corpo>
    </>
  );
}

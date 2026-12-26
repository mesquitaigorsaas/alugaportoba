import type { Metadata } from "next";
import Link from "next/link";
import { botaoEscuro, Corpo, Topo } from "@/components/blocos";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Política de privacidade" />
      <Corpo>
        <div className="max-w-2xl space-y-4 text-lg">
          <p>A política está em elaboração e será publicada antes da abertura dos cadastros.</p><p>Esta prévia não tem cadastro nem formulário que envie seus dados ao Aluga Porto. Ao abrir o WhatsApp, o Instagram ou o Facebook, valem as regras desses serviços.</p>
          <Link className={botaoEscuro} href="/contato">Tirar uma dúvida</Link>
        </div>
      </Corpo>
    </>
  );
}

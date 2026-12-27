import type { Metadata } from "next";
import Link from "next/link";
import { botaoEscuro, Corpo, Topo } from "@/components/blocos";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function Pagina() {
  return (
    <>
      <Topo titulo="Política de privacidade">
        <p>Minuta de 27/12/2026, usada só na fase de testes. O texto final será publicado antes da abertura do site.</p>
      </Topo>
      <Corpo>
        <div className="max-w-2xl space-y-8 text-lg">
          <section>
            <h2 className="text-2xl font-semibold">Dados do cadastro</h2>
            <p className="mt-2">Para criar a conta de anunciante, pedimos nome ou razão social, nome comercial, WhatsApp, e-mail e senha. Um segundo telefone é opcional. Também guardamos a data em que você aceitou os termos.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Para que usamos</h2>
            <p className="mt-2">Para dar acesso à conta, falar com você e, quando houver anúncio publicado, mostrar o nome comercial e o WhatsApp aos visitantes.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Fotos dos anúncios</h2>
            <p className="mt-2">Antes do envio, o site reduz as fotos e tira os dados escondidos nelas, como o local onde foram feitas. Qualquer pessoa com o endereço direto de uma foto consegue abri-la, mesmo antes de o anúncio ser publicado.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Acessos e denúncias</h2>
            <p className="mt-2">Contamos quantas vezes cada anúncio foi aberto e quantas vezes o botão do WhatsApp foi usado, sem registrar quem visitou. Em uma denúncia, guardamos o texto e o contato, se você informar. Só a equipe do Aluga Porto vê.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Avaliações do guia</h2>
            <p className="mt-2">Ao avaliar uma praia ou atração, você informa um nome, uma nota e um comentário. A equipe confere e, se publicar, os três aparecem no site para qualquer pessoa. Não pedimos e-mail nem telefone. Para tirar uma avaliação sua do ar ou apagá-la, fale com a gente pela página de contato.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Senha</h2>
            <p className="mt-2">A senha é guardada de forma protegida pelo serviço de autenticação. A equipe do Aluga Porto não consegue ver qual é.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Onde os dados ficam</h2>
            <p className="mt-2">Os dados da conta, os anúncios e as fotos ficam no Supabase, serviço de banco de dados e autenticação. O navegador guarda a sua sessão para você continuar conectado até sair da conta.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Seus pedidos</h2>
            <p className="mt-2">Você pode corrigir seus dados na área do anunciante. Para receber uma cópia ou pedir a exclusão da conta, fale com a gente pela página de contato.</p>
          </section>
          <section>
            <h2 className="text-2xl font-semibold">Outros serviços</h2>
            <p className="mt-2">Ao abrir o WhatsApp, o Instagram ou o Facebook, valem as regras desses serviços.</p>
          </section>
          <Link className={botaoEscuro} href="/contato">Tirar uma dúvida</Link>
        </div>
      </Corpo>
    </>
  );
}

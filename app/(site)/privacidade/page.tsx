import type { Metadata } from "next";
import Link from "next/link";
import { botaoEscuro, Corpo, Topo } from "@/components/blocos";
import { EMAIL, RESPONSAVEL } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidade" };

const dados = [
  ["Ao visitar o site", "Contamos quantas vezes cada anúncio foi aberto e quantas vezes o botão do WhatsApp foi usado, sem identificar quem visitou. Serve para medir o interesse nos anúncios."],
  ["Ao criar a conta de anunciante", "Pedimos nome ou razão social, nome comercial, WhatsApp, e-mail e senha. O segundo telefone é opcional. Também guardamos a data em que você aceitou os termos. Serve para dar acesso à conta, falar com você e publicar os anúncios."],
  ["Ao contratar um plano", "Quando houver planos pagos, guardaremos o plano, as datas e a situação do pagamento, para controlar a assinatura."],
  ["Ao avaliar um lugar", "Guardamos o nome informado, a nota e o comentário, para publicar a avaliação. Não pedimos e-mail nem telefone."],
  ["Ao fazer uma denúncia", "Guardamos o texto e o contato, se você informar, para investigar o caso. Só a equipe do Aluga Porto vê."],
];

export default function Pagina() {
  const email = <a className="font-semibold break-words text-mar underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>;
  const secoes: [string, React.ReactNode][] = [
    ["Quem cuida dos seus dados", <p key="a">O responsável é {RESPONSAVEL}. Para pedidos sobre dados pessoais, escreva para {email}.</p>],
    ["O que guardamos e para quê", (
      <dl key="b" className="space-y-4">
        {dados.map(([quando, texto]) => <div key={quando}><dt className="font-semibold">{quando}</dt><dd>{texto}</dd></div>)}
      </dl>
    )],
    ["Base legal", <p key="c">Usamos os dados para cumprir o combinado com o anunciante, por interesse legítimo em manter o site seguro, por obrigação legal e, nas avaliações, com a autorização de quem envia.</p>],
    ["O que aparece para todos", <p key="d">O nome comercial e o WhatsApp do anunciante, quando há anúncio publicado, e o nome, a nota e o comentário das avaliações aprovadas. O e-mail da conta, o segundo telefone e as denúncias não aparecem.</p>],
    ["Fotos dos anúncios", <p key="e">Antes do envio, o site reduz as fotos e tira os dados escondidos nelas, como o local onde foram feitas. Quem tiver o endereço direto de uma foto consegue abri-la, mesmo antes de o anúncio ser publicado.</p>],
    ["Com quem compartilhamos", (
      <div key="f" className="space-y-2">
        <p>Não vendemos dados. Usamos o Supabase, para banco de dados, login e fotos, o GitHub, para hospedar as páginas, e o Resend, para enviar avisos por e-mail à equipe. Esses serviços podem guardar dados fora do Brasil e registrar informações técnicas do acesso, como o endereço IP.</p>
        <p>Ao abrir os links do WhatsApp, do Google Maps, do Instagram ou do Facebook, valem as regras desses serviços.</p>
      </div>
    )],
    ["Seu navegador", <p key="g">O navegador guarda a sua sessão para você continuar conectado até sair da conta. Não usamos cookies de publicidade.</p>],
    ["Por quanto tempo", <p key="h">Os dados da conta ficam enquanto ela existir. Depois do encerramento, guardamos só o que a lei exigir ou o que for necessário para resolver uma disputa. As avaliações ficam até quem escreveu pedir a retirada ou o lugar sair do guia.</p>],
    ["Seus direitos", <p key="i">Você pode pedir acesso, correção, cópia ou exclusão dos seus dados, saber com quem foram compartilhados e retirar uma autorização. Escreva para {email}. Você também pode reclamar à ANPD, a autoridade brasileira de proteção de dados.</p>],
    ["Segurança", <p key="j">A senha é guardada de forma protegida, e a equipe não consegue ver qual é. Cada pessoa só acessa o que precisa. Se houver um incidente que possa causar risco ou dano relevante, avisaremos as pessoas afetadas e a ANPD.</p>],
    ["Menores de idade", <p key="k">O cadastro de anunciante é só para maiores de 18 anos.</p>],
    ["Mudanças nesta política", <p key="l">A data da última versão fica no topo da página. Mudanças importantes são avisadas no site.</p>],
  ];
  return (
    <>
      <Topo titulo="Política de privacidade">
        <p>Minuta de 28/12/2026, usada só na fase de testes. O texto final será publicado antes da abertura do site.</p>
      </Topo>
      <Corpo>
        <div className="max-w-2xl space-y-8 text-lg">
          {secoes.map(([titulo, texto], i) => (
            <section key={titulo}>
              <h2 className="mb-2 text-2xl font-semibold">{i + 1}. {titulo}</h2>
              {texto}
            </section>
          ))}
          <Link className={botaoEscuro} href="/contato">Tirar uma dúvida</Link>
        </div>
      </Corpo>
    </>
  );
}

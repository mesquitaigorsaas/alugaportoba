import type { Metadata } from "next";
import Link from "next/link";
import { botaoEscuro, Corpo, Topo } from "@/components/blocos";
import { RESPONSAVEL } from "@/lib/site";

export const metadata: Metadata = { title: "Termos de uso" };

const secoes: { titulo: string; textos: string[]; lista?: string[]; fim?: string }[] = [
  { titulo: "Quem somos", textos: [`O Aluga Porto é um site de divulgação de hospedagens e de informações turísticas do Litoral Sul da Bahia. O responsável é ${RESPONSAVEL}.`] },
  { titulo: "O que o site faz", textos: ["O Aluga Porto mostra os anúncios e põe o visitante em contato com o anunciante. Não é imobiliária, agência de viagens nem intermediário de reservas. Não recebe reservas nem pagamentos de hospedagem e não cobra comissão sobre elas."] },
  { titulo: "Antes de reservar", textos: ["Preço, disponibilidade, regras da casa, pagamento e cancelamento são combinados direto com o anunciante. Confirme tudo por escrito antes de pagar e desconfie de pedidos urgentes ou de preços muito baixos.", "Se um anúncio parecer golpe, denuncie na própria página dele."] },
  { titulo: "Conta de anunciante", textos: ["Para anunciar, é preciso ter 18 anos ou mais, informar dados verdadeiros e mantê-los atualizados. A senha é pessoal, e o anunciante responde pelo uso da própria conta."] },
  {
    titulo: "Regras dos anúncios",
    textos: ["O anunciante declara que:"],
    lista: ["pode oferecer a hospedagem anunciada;", "as informações e os preços são verdadeiros e atuais;", "tem direito de usar as fotos, que mostram a hospedagem de verdade;", "cumpre as leis e licenças que se aplicam à sua atividade."],
    fim: "Não são aceitos anúncios falsos, enganosos, ofensivos, discriminatórios ou ilegais.",
  },
  { titulo: "Aprovação", textos: ["Todo anúncio passa por uma conferência antes de ser publicado. Ela não é vistoria do imóvel nem garantia da hospedagem. O anúncio pode ser devolvido para correção ou suspenso, com o motivo informado ao anunciante."] },
  { titulo: "Planos e pagamento", textos: ["Quando houver planos pagos, valem os preços e benefícios mostrados no site no momento da contratação. Uma mudança de preço não altera o período já pago. O anunciante pode encerrar o plano quando quiser.", "Quem contrata pela internet como consumidor pode desistir em até 7 dias e receber o valor de volta."] },
  { titulo: "Avaliações", textos: ["As avaliações devem contar uma experiência verdadeira. A equipe confere cada uma e não publica ofensa, propaganda, dado pessoal ou texto que não fale do lugar. Críticas são publicadas. A equipe não muda a nota nem o texto."] },
  { titulo: "Guia turístico", textos: ["As informações são conferidas, mas horários, preços, acessos e condições do mar podem mudar. Confirme antes de ir."] },
  { titulo: "Anúncio de exemplo", textos: ["O site pode mostrar anúncios de exemplo, sempre identificados. Eles não são hospedagens reais."] },
  { titulo: "Conteúdo e fotos", textos: ["O anunciante continua dono das suas fotos e textos e autoriza o Aluga Porto a mostrá-los no site e na divulgação do anúncio, enquanto ele estiver ativo.", "A marca, o mascote e os textos do Aluga Porto não podem ser usados sem autorização. As fotos de outros autores seguem as licenças da página de créditos."] },
  { titulo: "Responsabilidade", textos: ["O anunciante responde pela hospedagem e pelo que publica. O Aluga Porto responde pelo funcionamento do site e pelos deveres que a lei lhe atribui. Nada nestes termos retira direitos garantidos por lei."] },
  { titulo: "Suspensão e encerramento", textos: ["A conta ou o anúncio pode ser suspenso por informação falsa, uso indevido ou descumprimento destes termos. O anunciante pode pedir para encerrar a conta quando quiser."] },
  { titulo: "Mudanças nestes termos", textos: ["Mudanças importantes são avisadas no site antes de valer."] },
  { titulo: "Lei e contato", textos: ["Valem as leis do Brasil. O consumidor pode procurar a Justiça da cidade onde mora."] },
];

export default function Pagina() {
  return (
    <>
      <Topo titulo="Termos de uso">
        <p>Minuta de 28/12/2026, usada só na fase de testes. O texto final será publicado antes da abertura do site.</p>
      </Topo>
      <Corpo>
        <div className="max-w-2xl space-y-8 text-lg">
          {secoes.map((s, i) => (
            <section key={s.titulo}>
              <h2 className="text-2xl font-semibold">{i + 1}. {s.titulo}</h2>
              {s.textos.map((t) => <p key={t} className="mt-2">{t}</p>)}
              {s.lista && <ul className="mt-2 list-disc space-y-1 pl-6">{s.lista.map((t) => <li key={t}>{t}</li>)}</ul>}
              {s.fim && <p className="mt-2">{s.fim}</p>}
            </section>
          ))}
          <Link className={botaoEscuro} href="/contato">Tirar uma dúvida</Link>
        </div>
      </Corpo>
    </>
  );
}

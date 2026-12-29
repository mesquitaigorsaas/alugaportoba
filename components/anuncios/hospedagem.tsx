"use client";

import { Bath, BedDouble, CalendarCheck, HandCoins, MessageCircle, Users } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CAMPOS_ANUNCIO, situacoes, textoDoPreco, type Anuncio } from "@/lib/anuncios";
import { exemplos, SLUG_EXEMPLO } from "@/lib/anuncio-exemplo";
import { separarDescricao } from "@/lib/descricao";
import { gruposDeItens, linkWhatsApp } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha, botaoSol } from "../blocos";
import { Aviso, linkTexto } from "../conta/comum";
import { Denuncia } from "./denuncia";
import { Galeria } from "./galeria";
import { IconeDoAssunto, IconeDoItem } from "./icones-itens";

type Contato = { business_name: string; whatsapp: string };
type Pagina = { chave: string; anuncio: Anuncio | null; contato: Contato | null; falhou: boolean };

const MENSAGEM = "Olá! Encontrei sua hospedagem no Aluga Porto e gostaria de saber mais informações sobre disponibilidade, valores e reservas.";

const titulosDosGrupos = { amenity: "Tudo para a sua estadia", accessibility: "Acessibilidade" };
const vantagens = [
  { Icone: MessageCircle, texto: "Fale direto com quem te recebe" },
  { Icone: HandCoins, texto: "Sem comissão do Aluga Porto na reserva" },
  { Icone: CalendarCheck, texto: "Confirme preço e datas antes de pagar" },
];

export function Hospedagem() {
  return <PaginaDaHospedagem chave={useSearchParams().get("h") ?? ""} />;
}

/** "inicial" vem pronta na página. A consulta ao banco traz o contato e o que mudou desde então. */
export function PaginaDaHospedagem({ chave, inicial }: { chave: string; inicial?: Anuncio }) {
  const exemplo = exemplos.find((e) => `${e.destinations.slug}/${SLUG_EXEMPLO}` === chave);
  return exemplo ? <Detalhes a={exemplo} contato={null} exemplo /> : <DoBanco chave={chave} inicial={inicial} />;
}

function DoBanco({ chave, inicial }: { chave: string; inicial?: Anuncio }) {
  const [pagina, setPagina] = useState<Pagina | null>(inicial ? { chave, anuncio: inicial, contato: null, falhou: false } : null);

  useEffect(() => {
    let ativo = true;
    async function abrir() {
      const [destino, slug] = chave.split("/");
      let falhou = !supabase;
      let anuncio: Anuncio | null = null;
      let contato: Contato | null = null;
      if (supabase && destino && slug) {
        const busca = await supabase.from("accommodations")
          .select(CAMPOS_ANUNCIO.replace("destinations(", "destinations!inner("))
          .eq("destinations.slug", destino).eq("slug", slug).maybeSingle<Anuncio>();
        falhou = Boolean(busca.error);
        anuncio = busca.data;
      }
      if (supabase && anuncio) {
        const { data } = await supabase.rpc("listing_contact", { listing: anuncio.id });
        contato = (data as Contato[] | null)?.[0] ?? null;
      }
      if (!ativo || (falhou && inicial)) return;
      setPagina({ chave, anuncio, contato, falhou });
      if (!anuncio) return;
      if (!inicial) document.title = `${anuncio.title}, ${anuncio.destinations.name} | Aluga Porto`;
      if (anuncio.status === "published") void supabase!.rpc("track_listing", { listing: anuncio.id, event: "view" }).then(() => {});
    }
    void abrir();
    return () => { ativo = false; };
  }, [chave, inicial]);

  if (pagina?.chave !== chave) return <p role="status" className="text-lg">Abrindo a hospedagem…</p>;
  const { anuncio: a, contato } = pagina;
  if (!a) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-4xl font-bold">{pagina.falhou ? "Não conseguimos abrir esta hospedagem" : "Hospedagem não encontrada"}</h1>
        <p className="mt-4 text-lg">{pagina.falhou ? "Confira sua internet e recarregue a página." : "O anúncio pode ter saído do ar. Veja as outras hospedagens publicadas."}</p>
        <Link href="/hospedagens" className={`${botaoEscuro} mt-6`}>Ver hospedagens</Link>
      </div>
    );
  }

  return <Detalhes a={a} contato={contato} />;
}

function Detalhes({ a, contato, exemplo = false }: { a: Anuncio; contato: Contato | null; exemplo?: boolean }) {
  // "Centro" traria uma lista de pousadas reais; o exemplo abre só a localidade.
  const cidade = a.destinations.slug === "porto-seguro" ? "" : ", Porto Seguro";
  const mapa = exemplo ? `${a.destinations.name}${cidade}, Bahia` : `${a.address}, ${a.destinations.name}, Bahia`;
  const dados = [
    { Icone: Users, n: a.guest_capacity, nome: a.guest_capacity === 1 ? "hóspede" : "hóspedes", antes: "Até " },
    { Icone: BedDouble, n: a.bedrooms, nome: a.bedrooms === 1 ? "quarto" : "quartos" },
    { Icone: Bath, n: a.bathrooms, nome: a.bathrooms === 1 ? "banheiro" : "banheiros" },
  ].filter((d) => d.n);
  const { abertura, partes } = separarDescricao(a.description);

  return (
    <article className="space-y-10">
      {exemplo && <Aviso tipo="ok"><strong>Anúncio de exemplo.</strong> Esta hospedagem não existe e não aceita reservas. A página mostra como o seu anúncio pode ficar no plano Essencial, com até 8 fotos.</Aviso>}
      {a.status !== "published" && <Aviso tipo="ok">Prévia do anúncio. Situação: {situacoes[a.status]}. Os visitantes não veem esta página.</Aviso>}
      <header>
        <p className="text-lg"><Link className={linkTexto} href={`/hospedagens?destino=${a.destinations.slug}`}>{a.destinations.name}</Link>, {a.accommodation_categories.name}</p>
        <h1 className="mt-2 text-4xl leading-[1.05] font-bold break-words sm:text-6xl">{a.title}</h1>
      </header>
      <Galeria titulo={a.title} fotos={a.accommodation_images} />
      {/* No celular, o preço e o contato vêm logo depois das fotos. */}
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <aside className="h-fit rounded-3xl bg-areia p-6 lg:sticky lg:top-28 lg:order-last">
          <p className="text-2xl font-bold">{textoDoPreco(a)}</p>
          {exemplo && <ContatoDeExemplo nome={a.title} />}
          {!exemplo && <p className="mt-2">{a.price_type === "on_request" ? "Peça os valores ao anunciante." : "Valor de referência."} Confirme preço e datas antes de reservar.</p>}
          {contato && (
            <>
              <p className="mt-5 break-words">Anunciante: <strong>{contato.business_name}</strong></p>
              <a
                className={`${botaoSol} mt-4 w-full`} target="_blank" rel="noopener noreferrer"
                href={linkWhatsApp(`${MENSAGEM}\n\n${a.title}`, contato.whatsapp)}
                onClick={() => { if (a.status === "published") void supabase!.rpc("track_listing", { listing: a.id, event: "whatsapp_click" }).then(() => {}); }}
              >
                Consultar disponibilidade pelo WhatsApp
              </a>
            </>
          )}
          <ul className="mt-6 space-y-3 border-t border-tinta/20 pt-5">
            {vantagens.map(({ Icone, texto }) => <li key={texto} className="flex items-center gap-3 font-semibold"><Icone aria-hidden="true" className="size-6 shrink-0 text-mar" strokeWidth={1.75} />{texto}</li>)}
          </ul>
          <p className="mt-5 text-base">{exemplo && "Nos anúncios reais: "}A negociação e o pagamento são feitos direto com o anunciante. O Aluga Porto não recebe reservas nem pagamentos.</p>
        </aside>
        <div className="min-w-0 space-y-12 text-lg">
          {dados.length > 0 && (
            <ul className="flex flex-wrap gap-x-10 gap-y-4 border-y border-tinta/20 py-5">
              {dados.map(({ Icone, n, nome, antes }) => (
                <li key={nome} className="flex items-center gap-3 text-xl font-bold"><Icone aria-hidden="true" className="size-7 shrink-0 text-mar" strokeWidth={1.75} />{antes}{n} {nome}</li>
              ))}
            </ul>
          )}
          {a.description && (
            <section>
              <h2 className="text-3xl font-bold">Conheça a hospedagem</h2>
              {abertura && <p className="mt-4 text-xl leading-relaxed break-words whitespace-pre-line">{abertura}</p>}
              {partes.length > 0 && (
                <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
                  {partes.map((p, i) => (
                    <div key={i} className="flex gap-4 sm:odd:last:col-span-full">
                      <IconeDoAssunto titulo={p.titulo} />
                      <div className="min-w-0">
                        <h3 className="text-xl font-bold break-words">{p.titulo}</h3>
                        <p className="mt-1 break-words whitespace-pre-line">{p.texto}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
          {gruposDeItens.filter((g) => a.amenities.some((c) => c.kind === g.tipo)).map((g) => (
            <section key={g.tipo}>
              <h2 className="text-3xl font-bold">{titulosDosGrupos[g.tipo]}</h2>
              <ul className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
                {a.amenities.filter((c) => c.kind === g.tipo).map((c) => <li key={c.id} className="flex items-center gap-3 font-semibold"><IconeDoItem slug={c.slug} /><span className="min-w-0">{c.name}</span></li>)}
              </ul>
            </section>
          ))}
          {a.address && (
            <section>
              <h2 className="text-3xl font-bold">Onde você vai ficar</h2>
              <p className="mt-3 break-words">{a.address}, {a.destinations.name}</p>
              <a className={`${botaoLinha} mt-4`} target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapa)}`}>Procurar no mapa</a>
            </section>
          )}
        </div>
      </div>
      {a.status === "published" && !exemplo && <Denuncia anuncio={a.id} />}
    </article>
  );
}

function ContatoDeExemplo({ nome }: { nome: string }) {
  const [clicou, setClicou] = useState(false);
  return (
    <>
      <p className="mt-2">Valor de referência. Confirme preço e datas antes de reservar.</p>
      <p className="mt-5">Anunciante: <strong>{nome}</strong> (fictício)</p>
      <button type="button" onClick={() => setClicou(true)} className={`${botaoSol} mt-4 w-full`}>Consultar disponibilidade pelo WhatsApp</button>
      <div role="status">
        {clicou && <p className="mt-3 rounded-xl bg-white p-4">Este é um exemplo. Em um anúncio real, a conversa com o anunciante abriria agora no WhatsApp, já com uma mensagem pronta.</p>}
      </div>
      <Link href="/anuncie" className={`${botaoLinha} mt-3 w-full`}>Anunciar minha hospedagem</Link>
    </>
  );
}

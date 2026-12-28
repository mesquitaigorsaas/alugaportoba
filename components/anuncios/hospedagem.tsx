"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CAMPOS_ANUNCIO, situacoes, textoDoPreco, type Anuncio } from "@/lib/anuncios";
import { exemplos, SLUG_EXEMPLO } from "@/lib/anuncio-exemplo";
import { gruposDeItens, linkWhatsApp } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha, botaoSol } from "../blocos";
import { Certo } from "../icones";
import { Aviso, linkTexto } from "../conta/comum";
import { Denuncia } from "./denuncia";
import { Galeria } from "./galeria";

type Contato = { business_name: string; whatsapp: string };
type Pagina = { chave: string; anuncio: Anuncio | null; contato: Contato | null; falhou: boolean };

const MENSAGEM = "Olá! Encontrei sua hospedagem no Aluga Porto e gostaria de saber mais informações sobre disponibilidade, valores e reservas.";

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function Hospedagem() {
  const chave = useSearchParams().get("h") ?? "";
  const exemplo = exemplos.find((e) => `${e.destinations.slug}/${SLUG_EXEMPLO}` === chave);
  return exemplo ? <Detalhes a={exemplo} contato={null} exemplo /> : <DoBanco chave={chave} />;
}

function DoBanco({ chave }: { chave: string }) {
  const [pagina, setPagina] = useState<Pagina | null>(null);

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
      if (!ativo) return;
      setPagina({ chave, anuncio, contato, falhou });
      if (!anuncio) return;
      document.title = `${anuncio.title}, ${anuncio.destinations.name} | Aluga Porto`;
      if (anuncio.status === "published") void supabase!.rpc("track_listing", { listing: anuncio.id, event: "view" }).then(() => {});
    }
    void abrir();
    return () => { ativo = false; };
  }, [chave]);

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
    a.guest_capacity && `Até ${contar(a.guest_capacity, "hóspede", "hóspedes")}`,
    a.bedrooms && contar(a.bedrooms, "quarto", "quartos"),
    a.bathrooms && contar(a.bathrooms, "banheiro", "banheiros"),
  ].filter(Boolean);

  return (
    <article className="space-y-10">
      {exemplo && <Aviso tipo="ok"><strong>Anúncio de exemplo.</strong> Esta hospedagem não existe e não aceita reservas. A página mostra como o seu anúncio pode ficar.</Aviso>}
      {a.status !== "published" && <Aviso tipo="ok">Prévia do anúncio. Situação: {situacoes[a.status]}. Os visitantes não veem esta página.</Aviso>}
      <header>
        <p className="text-lg"><Link className={linkTexto} href={`/hospedagens?destino=${a.destinations.slug}`}>{a.destinations.name}</Link>, {a.accommodation_categories.name}</p>
        <h1 className="mt-2 text-4xl leading-[1.05] font-bold break-words sm:text-6xl">{a.title}</h1>
      </header>
      <Galeria titulo={a.title} fotos={a.accommodation_images} />
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-10 text-lg">
          {dados.length > 0 && <p className="text-xl font-semibold">{dados.join(", ")}</p>}
          {a.description && (
            <section>
              <h2 className="text-3xl font-bold">Sobre a hospedagem</h2>
              <p className="mt-3 break-words whitespace-pre-line">{a.description}</p>
            </section>
          )}
          {gruposDeItens.filter((g) => a.amenities.some((c) => c.kind === g.tipo)).map((g) => (
            <section key={g.tipo}>
              <h2 className="text-3xl font-bold">{g.nome}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {a.amenities.filter((c) => c.kind === g.tipo).map((c) => <li key={c.id} className="flex items-center gap-3"><Certo />{c.name}</li>)}
              </ul>
            </section>
          ))}
          {a.address && (
            <section>
              <h2 className="text-3xl font-bold">Onde fica</h2>
              <p className="mt-3 break-words">{a.address}, {a.destinations.name}</p>
              <a className={`${botaoLinha} mt-4`} target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapa)}`}>Procurar no mapa</a>
            </section>
          )}
        </div>
        <aside className="h-fit rounded-3xl bg-areia p-6 lg:sticky lg:top-28">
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
          <p className="mt-5 text-base">{exemplo && "Nos anúncios reais: "}A negociação e o pagamento são feitos direto com o anunciante. O Aluga Porto não recebe reservas nem pagamentos.</p>
        </aside>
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

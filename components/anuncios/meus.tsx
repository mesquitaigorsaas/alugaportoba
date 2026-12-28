"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CAMPOS_CARTAO, enderecoDaFoto, linkDoAnuncio, ordenarFotos, situacoes, textoDoPreco, type Cartao } from "@/lib/anuncios";
import { CAMPOS_ASSINATURA, momento, mostrarData, somarDias, vigente, type Assinatura } from "@/lib/assinaturas";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha, botaoSol } from "../blocos";
import { Aviso, linkTexto } from "../conta/comum";

type Meu = Cartao & { review_note: string | null };

export function MeusAnuncios({ anunciante }: { anunciante: string }) {
  const [lista, setLista] = useState<Meu[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [planos, setPlanos] = useState<Assinatura[] | null>(null);

  useEffect(() => {
    let ativo = true;
    supabase!.from("accommodations").select(`${CAMPOS_CARTAO}, review_note`)
      .eq("advertiser_id", anunciante).order("created_at", { ascending: false })
      .overrideTypes<Meu[], { merge: false }>()
      .then(({ data, error }) => {
        if (!ativo) return;
        setLista(data);
        setFalhou(Boolean(error));
      });
    supabase!.from("subscriptions").select(CAMPOS_ASSINATURA).eq("advertiser_id", anunciante).overrideTypes<Assinatura[], { merge: false }>()
      .then(({ data }) => { if (ativo) setPlanos(data); });
    return () => { ativo = false; };
  }, [anunciante]);

  return (
    <>
    {planos && <ResumoDoPlano lista={planos} />}
    <section className="mb-14">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold">Seus anúncios</h2>
        <Link href="/conta/anuncio" className={botaoEscuro}>Criar anúncio</Link>
      </div>
      {falhou && <Aviso tipo="erro">Não conseguimos abrir seus anúncios. Recarregue a página.</Aviso>}
      {!lista && !falhou && <p role="status" className="text-lg">Abrindo seus anúncios…</p>}
      {lista?.length === 0 && <p className="text-lg">Você ainda não tem anúncios. Crie o primeiro, salve como rascunho e envie quando estiver pronto.</p>}
      <ul className="space-y-4">
        {lista?.map((a) => {
          const capa = ordenarFotos(a.accommodation_images)[0];
          return (
            <li key={a.id} className="flex flex-col gap-4 rounded-2xl border border-tinta/20 p-4 sm:flex-row sm:items-center">
              <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-mar-claro sm:h-24 sm:w-36">
                {capa && <Image src={enderecoDaFoto(capa.image_url)} alt="" fill sizes="(min-width: 640px) 9rem, 100vw" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-xl font-semibold break-words">{a.title}</h3>
                <p>{a.destinations.name}. {textoDoPreco(a)}.</p>
                <p className="font-semibold text-mar">{situacoes[a.status]}</p>
                {a.review_note && <p className="mt-1 break-words"><strong>Recado da equipe:</strong> {a.review_note}</p>}
              </div>
              <div className="flex gap-5">
                <Link className={linkTexto} href={linkDoAnuncio(a)}>Ver<span className="sr-only"> {a.title}</span></Link>
                {a.status !== "suspended" && <Link className={linkTexto} href={`/conta/anuncio?id=${a.id}`}>Editar<span className="sr-only"> {a.title}</span></Link>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
    </>
  );
}

function ResumoDoPlano({ lista }: { lista: Assinatura[] }) {
  const atual = vigente(lista);
  const pedido = lista.some((a) => momento(a) === "pedido");
  const renovado = lista.some((a) => momento(a) === "futura");
  const fase = atual && momento(atual);
  const texto = !atual ? (pedido ? "Seu pedido espera o pagamento." : "Escolha um plano para o seu anúncio aparecer no site.")
    : fase === "tolerancia" && !renovado ? `Venceu em ${mostrarData(atual.expiration_date)}. O anúncio fica no ar até ${mostrarData(somarDias(atual.expiration_date, 5))}.`
    : `Vale até ${mostrarData(atual.expiration_date)}.${pedido ? " Você tem um pedido esperando o pagamento." : ""}`;
  const chamada = pedido ? "Ver o pagamento" : !atual ? "Escolher meu plano" : fase === "em-dia" || renovado ? "Ver meu plano" : "Renovar agora";
  return (
    <section className="mb-12 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-areia p-6 text-lg">
      <div>
        <h2 className="text-2xl font-bold">{atual ? `Plano ${atual.plans?.name ?? ""}` : "Seu plano"}</h2>
        <p className="mt-1">{texto}</p>
      </div>
      <Link href="/conta/plano" className={!atual || pedido || (fase !== "em-dia" && !renovado) ? botaoSol : botaoLinha}>{chamada}</Link>
    </section>
  );
}

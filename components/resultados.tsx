"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { botaoEscuro, botaoLinha } from "@/components/blocos";
import { Aviso } from "@/components/conta/comum";
import { CAMPOS_CARTAO, enderecoDaFoto, lerPreco, linkDoAnuncio, ordenarFotos, textoDoPreco, type Cartao } from "@/lib/anuncios";
import { categorias, comodidades, destinos, linkWhatsApp } from "@/lib/site";
import { supabase } from "@/lib/supabase";

const POR_PAGINA = 12;
const campo = "mt-1 block h-13 w-full rounded-xl border border-tinta/40 bg-white px-3 text-base font-normal";
type Resposta = { chave: string; lista: Cartao[]; total: number; falhou: boolean };

async function consultar(filtros: URLSearchParams, inicio: number) {
  if (!supabase) return { data: [], count: 0, error: null };
  const pedidas = (filtros.get("comodidades") ?? "").split(",").filter((s) => comodidades.some((c) => c.slug === s));
  const destino = filtros.get("destino");
  const tipo = filtros.get("tipo");
  const hospedes = Number(filtros.get("hospedes"));
  const min = lerPreco(filtros.get("min") ?? "");
  const max = lerPreco(filtros.get("max") ?? "");
  const ordem = filtros.get("ordem");
  let campos: string = CAMPOS_CARTAO;
  if (destino) campos = campos.replace("destinations(", "destinations!inner(");
  if (tipo) campos = campos.replace("accommodation_categories(", "accommodation_categories!inner(");
  // Um vínculo por comodidade: a hospedagem precisa ter todas as marcadas.
  pedidas.forEach((_, i) => { campos += `, c${i}:amenities!inner(slug)`; });

  let busca = supabase.from("accommodations").select(campos, { count: "exact" }).eq("status", "published");
  if (destino) busca = busca.eq("destinations.slug", destino);
  if (tipo) busca = busca.eq("accommodation_categories.slug", tipo);
  if (Number.isInteger(hospedes) && hospedes > 0) busca = busca.gte("guest_capacity", hospedes);
  if (min !== null) busca = busca.gte("nightly_price", min);
  if (max !== null) busca = busca.lte("nightly_price", max);
  pedidas.forEach((slug, i) => { busca = busca.eq(`c${i}.slug`, slug); });
  busca = ordem === "menor" || ordem === "maior"
    ? busca.order("nightly_price", { ascending: ordem === "menor", nullsFirst: false })
    : busca.order("featured", { ascending: false }).order("created_at", { ascending: false });
  return busca.order("id").range(inicio, inicio + POR_PAGINA - 1).overrideTypes<Cartao[], { merge: false }>();
}

export function Resultados() {
  const router = useRouter();
  const filtros = useSearchParams();
  const chave = filtros.toString();
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const destino = destinos.find((d) => d.slug === filtros.get("destino"));
  const tipo = categorias.find((c) => c.slug === filtros.get("tipo"));
  const marcadas = (filtros.get("comodidades") ?? "").split(",");
  const busca = [tipo?.nome.toLowerCase() ?? "hospedagens", destino && `em ${destino.nome}`].filter(Boolean).join(" ");

  useEffect(() => {
    let ativo = true;
    void consultar(new URLSearchParams(chave), 0).then(({ data, count, error }) => {
      if (ativo) setResposta({ chave, lista: data ?? [], total: count ?? 0, falhou: Boolean(error) });
    });
    return () => { ativo = false; };
  }, [chave]);

  function filtrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const novos = new URLSearchParams();
    for (const nome of ["destino", "tipo", "hospedes", "min", "max", "ordem"]) {
      const valor = String(dados.get(nome) ?? "").trim();
      if (valor) novos.set(nome, valor);
    }
    const itens = dados.getAll("comodidades").join(",");
    if (itens) novos.set("comodidades", itens);
    const texto = novos.toString();
    router.push(texto ? `/hospedagens?${texto}` : "/hospedagens", { scroll: false });
  }

  async function mostrarMais() {
    if (!resposta) return;
    setCarregandoMais(true);
    const { data, error } = await consultar(new URLSearchParams(chave), resposta.lista.length);
    setCarregandoMais(false);
    setResposta((r) => r?.chave !== chave ? r : { ...r, lista: [...r.lista, ...(data ?? [])], falhou: Boolean(error) });
  }

  const pronta = resposta?.chave === chave ? resposta : null;
  const extras = ["hospedes", "min", "max", "comodidades"].some((f) => filtros.get(f));

  return (
    <>
      <form key={chave} onSubmit={filtrar} className="rounded-3xl bg-areia p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <label className="font-semibold">Destino
            <select name="destino" defaultValue={destino?.slug ?? ""} className={campo}>
              <option value="">Todos os destinos</option>
              {destinos.map((d) => <option key={d.slug} value={d.slug}>{d.nome}</option>)}
            </select>
          </label>
          <label className="font-semibold">Tipo de hospedagem
            <select name="tipo" defaultValue={tipo?.slug ?? ""} className={campo}>
              <option value="">Todos os tipos</option>
              {categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
            </select>
          </label>
          <label className="font-semibold">Ordenar por
            <select name="ordem" defaultValue={filtros.get("ordem") ?? ""} className={campo}>
              <option value="">Relevância</option>
              <option value="menor">Menor preço</option>
              <option value="maior">Maior preço</option>
            </select>
          </label>
          <button type="submit" className="h-13 rounded-xl bg-sol px-10 text-lg font-bold transition-colors hover:bg-tinta hover:text-white">Buscar</button>
        </div>
        <details open={extras} className="mt-4">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold underline">Mais filtros</summary>
          <div className="mt-2 grid gap-4 sm:grid-cols-3">
            <label className="font-semibold">Hóspedes
              <input name="hospedes" type="number" inputMode="numeric" min={1} max={1000} defaultValue={filtros.get("hospedes") ?? ""} className={campo} />
            </label>
            <label className="font-semibold">Diária mínima (R$)
              <input name="min" inputMode="decimal" defaultValue={filtros.get("min") ?? ""} className={campo} />
            </label>
            <label className="font-semibold">Diária máxima (R$)
              <input name="max" inputMode="decimal" defaultValue={filtros.get("max") ?? ""} className={campo} />
            </label>
          </div>
          <p className="mt-2">Ao filtrar por preço, as hospedagens com preço sob consulta não aparecem.</p>
          <fieldset className="mt-4">
            <legend className="font-semibold">Comodidades</legend>
            <div className="mt-1 grid gap-x-5 sm:grid-cols-3 lg:grid-cols-5">
              {comodidades.map((c) => (
                <label key={c.slug} className="flex min-h-11 items-center gap-2.5">
                  <input type="checkbox" name="comodidades" value={c.slug} defaultChecked={marcadas.includes(c.slug)} className="size-5 accent-mar" />{c.nome}
                </label>
              ))}
            </div>
          </fieldset>
        </details>
      </form>

      <div aria-live="polite" className="mt-10">
        {!pronta && <p className="text-lg">Buscando hospedagens…</p>}
        {pronta?.falhou && <Aviso tipo="erro">Não conseguimos buscar agora. Confira sua internet e tente de novo.</Aviso>}
        {pronta && !pronta.falhou && pronta.total === 0 && (
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold">Nenhum resultado para {busca}</h2>
            <p className="mt-3 text-lg">
              {chave ? "Tente outro destino ou use menos filtros." : "Ainda não há anúncios publicados no novo site."} Se quiser ajuda para encontrar um lugar, fale com a gente pelo WhatsApp.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a className={botaoEscuro} href={linkWhatsApp(`Olá! Vim pelo site Aluga Porto e procuro ${busca}.`)}>Pedir ajuda no WhatsApp</a>
              {chave && <Link className={botaoLinha} href="/hospedagens">Limpar filtros</Link>}
            </div>
          </div>
        )}
        {pronta && pronta.total > 0 && (
          <h2 className="text-2xl font-semibold">{pronta.total === 1 ? "1 hospedagem encontrada" : `${pronta.total} hospedagens encontradas`}</h2>
        )}
      </div>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {pronta?.lista.map((a) => {
          const capa = ordenarFotos(a.accommodation_images)[0];
          return (
            <li key={a.id}>
              <Link href={linkDoAnuncio(a)} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-tinta/15 bg-white">
                <div className="relative aspect-4/3 overflow-hidden bg-mar-claro">
                  {capa && <Image src={enderecoDaFoto(capa.image_url)} alt={capa.alt_text ?? `Foto de ${a.title}`} fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" />}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p>{a.destinations.name}, {a.accommodation_categories.name}</p>
                  <h3 className="mt-1 text-2xl leading-tight font-bold break-words">{a.title}</h3>
                  {a.guest_capacity && <p className="mt-2">Até {a.guest_capacity} {a.guest_capacity === 1 ? "hóspede" : "hóspedes"}</p>}
                  <p className="mt-auto pt-4 text-lg font-semibold">{textoDoPreco(a)}</p>
                  <span className="mt-3 font-semibold text-mar group-hover:underline">Ver hospedagem</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {pronta && pronta.lista.length < pronta.total && (
        <button type="button" onClick={mostrarMais} disabled={carregandoMais} className={`${botaoLinha} mt-8`}>{carregandoMais ? "Aguarde…" : "Mostrar mais"}</button>
      )}
    </>
  );
}

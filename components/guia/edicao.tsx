"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { criarSlug, prepararFoto, type Item } from "@/lib/anuncios";
import { enderecoDaFotoGuia, fotosDaFicha, guia, linkDaFicha, textos, type Ficha, type FotoGuia, type Tipo } from "@/lib/guia";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha } from "../blocos";
import { AindaFechado, Aviso, Campo, Enviar, linkTexto, useAcesso } from "../conta/comum";

type Recado = { tipo: "ok" | "erro"; texto: string } | null;
type Dados = { chave: string; fichas: Ficha[]; destinos: Item[]; temas: Item[] };

const caixa = "mt-1.5 block w-full rounded-lg border border-tinta/40 bg-white p-3 text-lg font-normal";
const dia = (data: string) => new Date(data).toLocaleDateString("pt-BR");
const endereco = (tipo: Tipo, id?: string) => `/admin/guia?tipo=${tipo}${id ? `&id=${id}` : ""}`;

export function EdicaoDoGuia() {
  const acesso = useAcesso();
  const filtros = useSearchParams();
  const tipo: Tipo = filtros.get("tipo") === "atracoes" ? "atracoes" : "praias";
  const id = filtros.get("id");
  const [dados, setDados] = useState<Dados | null>(null);
  const [falhou, setFalhou] = useState(false);

  const abrir = useCallback(async () => {
    if (!supabase || !acesso.editor) return;
    const lista = (tabela: string) => supabase!.from(tabela).select("id, name, slug").eq("status", "published")
      .order("display_order").overrideTypes<Item[], { merge: false }>();
    const [f, d, t] = await Promise.all([
      supabase.from(guia[tipo].tabela).select(guia[tipo].campos).order("display_order").order("name").overrideTypes<Ficha[], { merge: false }>(),
      lista("destinations"),
      lista("tourism_categories"),
    ]);
    setFalhou(Boolean(f.error || d.error || t.error));
    if (f.data && d.data && t.data) setDados({ chave: tipo, fichas: f.data, destinos: d.data, temas: t.data.filter((x) => x.slug !== "praias") });
  }, [acesso.editor, tipo]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  if (!supabase) return <AindaFechado />;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (!acesso.carregando && !acesso.editor) {
    return <div className="space-y-5 text-lg"><p>Esta página é só para quem cuida do guia do Aluga Porto.</p><Link href="/conta" className={botaoEscuro}>Ir para minha conta</Link></div>;
  }
  if (acesso.carregando || dados?.chave !== tipo) return <p role="status" className="text-lg">Abrindo…</p>;

  if (id) {
    const ficha = dados.fichas.find((f) => f.id === id);
    if (!ficha && id !== "nova") return <div className="space-y-5 text-lg"><p>Esta ficha não existe mais.</p><Link href={endereco(tipo)} className={botaoEscuro}>Voltar à lista</Link></div>;
    return <Formulario key={id} tipo={tipo} ficha={ficha} dados={dados} aoMudar={abrir} />;
  }

  return (
    <div className="max-w-4xl text-lg">
      <nav aria-label="Partes do guia" className="flex flex-wrap gap-3">
        {(["praias", "atracoes"] as const).map((t) => (
          <Link key={t} href={endereco(t)} aria-current={t === tipo ? "page" : undefined} className={t === tipo ? botaoEscuro : botaoLinha}>{t === "praias" ? "Praias" : "O que fazer"}</Link>
        ))}
      </nav>
      <p className="mt-8"><Link href={endereco(tipo, "nova")} className={linkTexto}>Adicionar {guia[tipo].um}</Link></p>
      {dados.destinos.map((d) => {
        const daqui = dados.fichas.filter((f) => f.destination_id === d.id);
        return (
          <section key={d.id} className="mt-10">
            <h2 className="text-2xl font-bold">{d.name}</h2>
            {daqui.length === 0 && <p className="mt-2">Nada cadastrado.</p>}
            <ul className="mt-3 divide-y divide-tinta/15 border-y border-tinta/15">
              {daqui.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold break-words">{f.name}</h3>
                    <p className="text-base">{f.status === "published" ? "Publicada" : "Rascunho"}, {f.fotos.length === 1 ? "1 foto" : `${f.fotos.length} fotos`}{f.reviewed_at && `, conferida em ${dia(f.reviewed_at)}`}</p>
                  </div>
                  <Link href={endereco(tipo, f.id)} className={`${linkTexto} inline-flex min-h-11 items-center`}>Editar<span className="sr-only"> {f.name}</span></Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Formulario({ tipo, ficha, dados, aoMudar }: { tipo: Tipo; ficha?: Ficha; dados: Dados; aoMudar: () => Promise<void> }) {
  const router = useRouter();
  const [recado, setRecado] = useState<Recado>(null);
  const [enviando, setEnviando] = useState(false);
  const g = guia[tipo];

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const texto = (nome: string) => String(form.get(nome) ?? "").trim();
    const publicar = texto("situacao") === "published";
    const conferi = form.get("conferi") === "sim";
    setRecado(null);
    if (publicar && !conferi && !ficha?.reviewed_at) {
      setRecado({ tipo: "erro", texto: "Para publicar, confira as informações e marque a caixa “Conferi as informações hoje”." });
      return;
    }
    const linha = {
      name: texto("nome"), destination_id: texto("destino"), description: texto("descricao") || null, source: texto("fonte") || null,
      display_order: Number(texto("ordem")) || 0, status: publicar ? "published" : "draft",
      ...Object.fromEntries(textos[tipo].map((t) => [t.campo, texto(t.campo) || null])),
      ...(tipo === "atracoes" && { category_id: texto("tema") }),
      ...(conferi && { reviewed_at: new Date().toISOString() }),
      ...(!ficha && { slug: criarSlug(texto("nome")) }),
    };
    setEnviando(true);
    const tabela = supabase!.from(g.tabela);
    const { data, error } = await (ficha ? tabela.update(linha).eq("id", ficha.id) : tabela.insert(linha))
      .select("id").overrideTypes<{ id: string }[], { merge: false }>();
    if (!error && data.length === 1) await aoMudar();
    setEnviando(false);
    if (error?.code === "23505") setRecado({ tipo: "erro", texto: `Já existe uma ${g.um} com esse nome neste destino.` });
    else if (error || data.length !== 1) setRecado({ tipo: "erro", texto: "Não conseguimos salvar. Recarregue a página e tente de novo." });
    else if (!ficha) router.replace(endereco(tipo, data[0].id));
    else setRecado({ tipo: "ok", texto: publicar ? "Salvo e publicado." : "Salvo como rascunho. Os visitantes não veem." });
  }

  return (
    <div className="grid gap-12 text-lg lg:grid-cols-[1.4fr_1fr]">
      <section className="min-w-0">
        <p><Link href={endereco(tipo)} className={linkTexto}>Voltar à lista</Link></p>
        <h2 className="mt-4 text-3xl font-bold break-words">{ficha?.name ?? `Adicionar ${g.um}`}</h2>
        {ficha && <p className="mt-2"><Link href={linkDaFicha(tipo, ficha)} target="_blank" className={linkTexto}>Ver a página</Link></p>}
        <form method="post" onSubmit={salvar} className="mt-6 space-y-5">
          <Campo rotulo="Nome" name="nome" defaultValue={ficha?.name} minLength={2} maxLength={120} required />
          <label className="block font-semibold">Destino
            <select name="destino" defaultValue={ficha?.destination_id ?? ""} required className={caixa}>
              <option value="">Escolha</option>
              {dados.destinos.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          {tipo === "atracoes" && (
            <label className="block font-semibold">Tema
              <select name="tema" defaultValue={ficha?.category_id ?? ""} required className={caixa}>
                <option value="">Escolha</option>
                {dados.temas.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
          )}
          <label className="block font-semibold">Descrição
            <textarea name="descricao" defaultValue={ficha?.description ?? ""} rows={4} maxLength={3000} required className={caixa} />
          </label>
          {textos[tipo].map((t) => (
            <label key={t.campo} className="block font-semibold">{t.nome}
              <textarea name={t.campo} defaultValue={ficha?.[t.campo] ?? ""} rows={3} maxLength={2000} className={caixa} />
            </label>
          ))}
          <label className="block font-semibold">Fontes (não aparecem na página)
            <textarea name="fonte" defaultValue={ficha?.source ?? ""} rows={3} maxLength={2000} className={`${caixa} break-all`} />
          </label>
          <Campo rotulo="Posição na lista" name="ordem" type="number" min={0} max={999} defaultValue={ficha?.display_order ?? 99} />
          <label className="block font-semibold">Situação
            <select name="situacao" defaultValue={ficha?.status === "published" ? "published" : "draft"} className={caixa}>
              <option value="draft">Rascunho</option>
              <option value="published">Publicada</option>
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" name="conferi" value="sim" className="size-5 shrink-0 accent-mar" />
            <span>Conferi as informações hoje{ficha?.reviewed_at && ` (última vez em ${dia(ficha.reviewed_at)})`}</span>
          </label>
          {recado && <Aviso tipo={recado.tipo}>{recado.texto}</Aviso>}
          <Enviar enviando={enviando}>Salvar</Enviar>
        </form>
      </section>
      {ficha ? <FotosDaFicha tipo={tipo} ficha={ficha} aoMudar={aoMudar} /> : <p>Salve primeiro. Depois você adiciona as fotos.</p>}
    </div>
  );
}

function FotosDaFicha({ tipo, ficha, aoMudar }: { tipo: Tipo; ficha: Ficha; aoMudar: () => Promise<void> }) {
  const [recado, setRecado] = useState<Recado>(null);
  const [enviando, setEnviando] = useState(false);
  const lista = [...ficha.fotos].sort((a, b) => a.display_order - b.display_order);
  const pasta = supabase!.storage.from("turismo");
  const tabela = () => supabase!.from(guia[tipo].tabelaFotos);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const form = new FormData(formulario);
    setRecado(null);
    setEnviando(true);
    try {
      const { arquivo, extensao } = await prepararFoto(form.get("foto") as File);
      const caminho = `${ficha.id}/${crypto.randomUUID()}.${extensao}`;
      const envio = await pasta.upload(caminho, arquivo, { contentType: arquivo.type, cacheControl: "31536000" });
      if (envio.error) throw envio.error;
      const { error } = await tabela().insert({
        [guia[tipo].vinculo]: ficha.id, image_url: caminho, alt_text: String(form.get("texto")).trim(), credit: String(form.get("autor")).trim(),
        display_order: Math.max(0, ...lista.map((f) => f.display_order)) + 1,
      });
      if (error) {
        await pasta.remove([caminho]);
        throw error;
      }
      formulario.reset();
      await aoMudar();
      setRecado({ tipo: "ok", texto: "Foto adicionada." });
    } catch {
      setRecado({ tipo: "erro", texto: "Não conseguimos enviar a foto. Use JPG, PNG ou WebP e tente de novo." });
    }
    setEnviando(false);
  }

  async function apagar(f: FotoGuia) {
    if (!window.confirm("Apagar esta foto?")) return;
    setEnviando(true);
    const { data, error } = await tabela().delete().eq("id", f.id).select("id");
    const certo = !error && data.length === 1;
    if (certo) await pasta.remove([f.image_url]);
    await aoMudar();
    setEnviando(false);
    setRecado(certo ? { tipo: "ok", texto: "Foto apagada." } : { tipo: "erro", texto: "Não conseguimos apagar a foto." });
  }

  return (
    <section className="min-w-0">
      <h2 className="text-2xl font-bold">Fotos</h2>
      <p className="mt-2">Use só fotos suas ou com autorização. O nome do autor aparece na página.</p>
      {!lista.length && fotosDaFicha(tipo, ficha).length > 0 && <p className="mt-2">Hoje a página mostra uma foto de uso livre. Ela sai quando você adicionar a sua.</p>}
      <ul className="mt-4 grid grid-cols-2 gap-4">
        {lista.map((f) => (
          <li key={f.id}>
            <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-mar-claro">
              <Image src={enderecoDaFotoGuia(f.image_url)} alt={f.alt_text} fill sizes="14rem" className="object-cover" />
            </div>
            <p className="mt-1 text-base break-words">Foto: {f.credit}</p>
            <button type="button" disabled={enviando} onClick={() => apagar(f)} className="min-h-11 font-semibold text-red-700 underline">Apagar</button>
          </li>
        ))}
      </ul>
      <form method="post" onSubmit={enviar} className="mt-5 space-y-4">
        <Campo rotulo="Foto" name="foto" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-1.5 block w-full rounded-lg border border-tinta/40 bg-white p-3 text-base" />
        <Campo rotulo="O que a foto mostra" name="texto" minLength={3} maxLength={200} required />
        <Campo rotulo="Autor da foto" name="autor" minLength={2} maxLength={120} required />
        {recado && <Aviso tipo={recado.tipo}>{recado.texto}</Aviso>}
        <Enviar enviando={enviando}>Adicionar foto</Enviar>
      </form>
    </section>
  );
}

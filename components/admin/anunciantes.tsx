"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { situacoesDaConta, type SituacaoConta } from "@/lib/admin";
import { situacoes, type Situacao } from "@/lib/anuncios";
import { linkWhatsApp } from "@/lib/site";
import { lerTelefone, mostrarTelefone, supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha } from "../blocos";
import { AindaFechado, Aviso, Campo, Enviar, formulario, linkTexto, SoEquipe, useAcesso } from "../conta/comum";
import { PlanoDoAnunciante } from "../conta/plano";

type Anunciante = {
  id: string; user_id: string | null; business_name: string; whatsapp: string; contact_email: string | null;
  status: SituacaoConta; authorized_at: string | null; created_at: string;
  accommodations: { id: string; title: string; status: Situacao }[];
};
type Recado = { tipo: "ok" | "erro"; texto: string } | null;

const CAMPOS = "id, user_id, business_name, whatsapp, contact_email, status, authorized_at, created_at, accommodations(id, title, status)";
const LIMITE = 100;
const dia = (data: string) => new Date(data).toLocaleDateString("pt-BR");
const naoAbriu = <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;

export function Anunciantes() {
  const acesso = useAcesso();
  const id = useSearchParams().get("id");
  if (!supabase) return <AindaFechado />;
  if (acesso.falhou) return naoAbriu;
  if (acesso.carregando) return <p role="status" className="text-lg">Abrindo…</p>;
  if (!acesso.equipe) return <SoEquipe />;
  if (id === "novo") return <Formulario />;
  return id ? <Detalhe key={id} id={id} usuario={acesso.usuario} principal={acesso.principal} /> : <Lista />;
}

function Lista() {
  const [nome, setNome] = useState("");
  const [lista, setLista] = useState<Anunciante[] | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let ativo = true;
    supabase!.from("advertisers").select(CAMPOS).ilike("business_name", `%${nome.replace(/[\\%_]/g, "\\$&")}%`)
      .order("business_name").limit(LIMITE).overrideTypes<Anunciante[], { merge: false }>()
      .then(({ data, error }) => {
        if (!ativo) return;
        setLista(data);
        setFalhou(Boolean(error));
      });
    return () => { ativo = false; };
  }, [nome]);

  return (
    <div className="max-w-4xl text-lg">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <form onSubmit={(e) => { e.preventDefault(); setNome(String(new FormData(e.currentTarget).get("nome")).trim()); }} className="flex flex-wrap items-end gap-3">
          <label className="font-semibold">Nome comercial
            <input type="search" name="nome" className="mt-1 block min-h-12 w-full rounded-lg border border-tinta/40 bg-white px-4 font-normal" />
          </label>
          <button type="submit" className={botaoLinha}>Procurar</button>
        </form>
        <Link href="/admin/anunciantes?id=novo" className={botaoEscuro}>Cadastrar anunciante</Link>
      </div>
      <div className="mt-8">
        {falhou ? naoAbriu : !lista && <p role="status">Abrindo…</p>}
        {lista?.length === 0 && <p>{nome ? "Nenhum anunciante com esse nome." : "Nenhum anunciante cadastrado."}</p>}
        {lista?.length === LIMITE && <p className="mb-4">Mostrando {LIMITE}. Procure pelo nome para achar os outros.</p>}
        {lista && lista.length > 0 && (
          <ul className="divide-y divide-tinta/15 border-y border-tinta/15">
            {lista.map((a) => {
              const noAr = a.accommodations.filter((x) => x.status === "published").length;
              return (
                <li key={a.id} className="py-4">
                  <Link href={`/admin/anunciantes?id=${a.id}`} className={`${linkTexto} text-xl break-words`}>{a.business_name}</Link>
                  <p>{situacoesDaConta[a.status]}. {a.accommodations.length} {a.accommodations.length === 1 ? "anúncio" : "anúncios"}, {noAr} no ar. {a.user_id ? "Tem conta própria." : "Cadastrado pela equipe."}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Detalhe({ id, usuario, principal }: { id: string; usuario?: string; principal: boolean }) {
  const [a, setA] = useState<Anunciante | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [recado, setRecado] = useState<Recado>(null);
  const [ocupado, setOcupado] = useState(false);

  const abrir = useCallback(async () => {
    const { data, error } = await supabase!.from("advertisers").select(CAMPOS).eq("id", id).maybeSingle<Anunciante>();
    setA(data);
    setFalhou(Boolean(error) || !data);
  }, [id]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  const voltar = <p><Link href="/admin/anunciantes" className={linkTexto}>Voltar à lista</Link></p>;
  if (falhou) return <div className="space-y-5 text-lg"><Aviso tipo="erro">Não encontramos este anunciante.</Aviso>{voltar}</div>;
  if (!a) return <p role="status" className="text-lg">Abrindo…</p>;

  async function mudar(status: SituacaoConta) {
    const saem = a!.accommodations.some((x) => x.status === "published") ? " Os anúncios dele saem do ar." : "";
    if (status !== "active" && !window.confirm(`${status === "blocked" ? "Bloquear" : "Suspender"} “${a!.business_name}”?${saem}`)) return;
    setOcupado(true);
    const { data, error } = await supabase!.from("advertisers").update({ status }).eq("id", id).select("id");
    await abrir();
    setOcupado(false);
    setRecado(error || data.length !== 1 ? { tipo: "erro", texto: "Não conseguimos mudar a situação. Tente de novo." }
      : { tipo: "ok", texto: status === "active" ? "Anunciante ativo de novo. Os anúncios publicados voltaram ao site." : `Anunciante ${situacoesDaConta[status].toLowerCase()}. Os anúncios dele não aparecem no site.` });
  }

  return (
    <div className="space-y-12 text-lg">
      {voltar}
      <div>
        <h2 className="text-3xl font-bold break-words">{a.business_name}</h2>
        <p className="mt-2">Situação: <strong>{situacoesDaConta[a.status]}</strong>. {a.user_id ? `Criou a conta em ${dia(a.created_at)}.` : `Cadastrado pela equipe em ${dia(a.created_at)}, com autorização registrada em ${dia(a.authorized_at!)}.`}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a className={botaoLinha} href={linkWhatsApp("Olá! Aqui é do Aluga Porto.", a.whatsapp)} target="_blank" rel="noopener">Falar no WhatsApp</a>
          {a.user_id === usuario ? <p>Este é o seu próprio cadastro.</p> : a.status === "active" ? (
            <>
              <button type="button" disabled={ocupado} onClick={() => mudar("suspended")} className={botaoLinha}>Suspender</button>
              <button type="button" disabled={ocupado} onClick={() => mudar("blocked")} className={botaoLinha}>Bloquear</button>
            </>
          ) : <button type="button" disabled={ocupado} onClick={() => mudar("active")} className={botaoEscuro}>Reativar</button>}
        </div>
        {recado && <div className="mt-5 max-w-2xl"><Aviso tipo={recado.tipo}>{recado.texto}</Aviso></div>}
      </div>
      <section>
        <h2 className="text-2xl font-semibold">Anúncios</h2>
        {a.accommodations.length === 0 && <p className="mt-3">Nenhum anúncio ainda.</p>}
        <ul className="mt-3 max-w-2xl divide-y divide-tinta/15">
          {a.accommodations.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-6 py-2">
              <span className="min-w-0 break-words">{x.title}: {situacoes[x.status].toLowerCase()}</span>
              <Link href={`/conta/anuncio?id=${x.id}`} className={`${linkTexto} inline-flex min-h-11 items-center`}>Editar<span className="sr-only"> {x.title}</span></Link>
            </li>
          ))}
        </ul>
        <Link href={`/conta/anuncio?anunciante=${a.id}`} className={`${botaoEscuro} mt-4`}>Criar anúncio para este anunciante</Link>
      </section>
      {principal ? <PlanoDoAnunciante anunciante={a.id} principal /> : <p><Link href="/admin/assinaturas" className={linkTexto}>Ver as assinaturas</Link></p>}
      <section>
        <h2 className="mb-5 text-2xl font-semibold">Dados</h2>
        <Formulario atual={a} aoSalvar={abrir} />
      </section>
    </div>
  );
}

function Formulario({ atual, aoSalvar }: { atual?: Anunciante; aoSalvar?: () => Promise<void> }) {
  const router = useRouter();
  const [recado, setRecado] = useState<Recado>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    const whatsapp = lerTelefone(texto("whatsapp"));
    if (!whatsapp) {
      setRecado({ tipo: "erro", texto: "Confira o WhatsApp. Use o DDD, como em (73) 99999-9999." });
      return;
    }
    setRecado(null);
    setEnviando(true);
    const linha = { business_name: texto("negocio"), whatsapp, contact_email: texto("contato") || null };
    const tabela = supabase!.from("advertisers");
    const { data, error } = await (atual ? tabela.update(linha).eq("id", atual.id) : tabela.insert({ ...linha, authorized_at: new Date().toISOString() })).select("id");
    if (error || data.length !== 1) setRecado({ tipo: "erro", texto: "Não conseguimos salvar. Confira os dados e tente de novo." });
    else if (atual) {
      await aoSalvar?.();
      setRecado({ tipo: "ok", texto: "Dados salvos." });
    } else router.replace(`/admin/anunciantes?id=${data[0].id}`);
    setEnviando(false);
  }

  return (
    <form method="post" onSubmit={salvar} className={formulario}>
      {!atual && <p>Use quando a hospedagem pede para o Aluga Porto cuidar do anúncio. Ela não precisa criar conta.</p>}
      <Campo rotulo="Nome comercial" name="negocio" defaultValue={atual?.business_name} minLength={2} maxLength={120} required />
      <Campo rotulo="WhatsApp com DDD" name="whatsapp" type="tel" defaultValue={mostrarTelefone(atual?.whatsapp ?? null)} ajuda="Os visitantes falam com este número." required />
      <Campo rotulo="E-mail de contato (opcional)" name="contato" type="email" defaultValue={atual?.contact_email ?? ""} maxLength={254} />
      {!atual && (
        <label className="flex items-start gap-3">
          <input type="checkbox" required className="mt-1 size-5 shrink-0 accent-mar" />
          <span>O anunciante autorizou o Aluga Porto a publicar os dados, os textos e as fotos da hospedagem.</span>
        </label>
      )}
      {recado && <Aviso tipo={recado.tipo}>{recado.texto}</Aviso>}
      <div className="flex flex-wrap items-center gap-5">
        <Enviar enviando={enviando}>{atual ? "Salvar dados" : "Cadastrar"}</Enviar>
        {!atual && <Link href="/admin/anunciantes" className={linkTexto}>Cancelar</Link>}
      </div>
    </form>
  );
}

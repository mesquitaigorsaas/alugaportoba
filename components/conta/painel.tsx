"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { linkWhatsApp } from "@/lib/site";
import { lerTelefone, supabase } from "@/lib/supabase";
import { MeusAnuncios } from "../anuncios/meus";
import { botaoEscuro, botaoLinha } from "../blocos";
import { AindaFechado, Aviso, Campo, Enviar, formulario, linkTexto, useSessao } from "./comum";

type Conta = {
  name: string;
  phone: string | null;
  role: "advertiser" | "editor" | "operator" | "admin";
  status: "active" | "suspended" | "blocked";
  advertisers: {
    id: string;
    business_name: string;
    whatsapp: string;
    contact_email: string | null;
    status: "active" | "suspended" | "blocked";
  } | null;
};

const papeis = {
  advertiser: "Anunciante",
  editor: "Editor de conteúdo",
  operator: "Administrador operacional",
  admin: "Administrador principal",
};

function mostrarTelefone(numero: string | null) {
  const n = (numero ?? "").replace(/^55(?=\d{10,11}$)/, "");
  return n.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}

export function Painel() {
  const router = useRouter();
  const sessao = useSessao();
  const usuario = sessao?.user.id;
  const [conta, setConta] = useState<Conta | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [pendentes, setPendentes] = useState(0);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (sessao === null) router.replace("/conta/entrar");
  }, [sessao, router]);

  useEffect(() => {
    if (!supabase || !usuario) return;
    let ativo = true;
    supabase
      .from("profiles")
      .select("name, phone, role, status, advertisers(id, business_name, whatsapp, contact_email, status)")
      .eq("id", usuario)
      .single<Conta>()
      .then(({ data, error }) => {
        if (!ativo) return;
        setConta(data);
        setFalhou(Boolean(error));
      });
    return () => { ativo = false; };
  }, [usuario]);

  const daEquipe = conta !== null && conta.role !== "advertiser" && conta.status === "active";
  useEffect(() => {
    if (!supabase || !daEquipe) return;
    let ativo = true;
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending")
      .then(({ count }) => { if (ativo) setPendentes(count ?? 0); });
    return () => { ativo = false; };
  }, [daEquipe]);

  if (!supabase) return <AindaFechado />;
  const banco = supabase;

  const sair = (
    <button type="button" className={botaoLinha} onClick={() => banco.auth.signOut({ scope: "local" })}>Sair da conta</button>
  );

  if (falhou) {
    return <div className={formulario}><Aviso tipo="erro">Não conseguimos abrir seus dados. Recarregue a página.</Aviso>{sair}</div>;
  }
  if (!sessao || !conta) return <p role="status" className="text-lg">Abrindo sua conta…</p>;

  const anunciante = conta.advertisers;
  const bloqueada = conta.status !== "active" || (anunciante !== null && anunciante.status !== "active");

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    const telefone = texto("telefone") ? lerTelefone(texto("telefone")) : "";
    const whatsapp = anunciante ? lerTelefone(texto("whatsapp")) : "";
    setSalvo(false);
    if (telefone === null || whatsapp === null) {
      setErro("Confira o WhatsApp e o telefone. Use o DDD, como em (73) 99999-9999.");
      return;
    }
    setErro("");
    setEnviando(true);
    // .select() confirma que a linha mudou mesmo: sem permissão, o banco não altera nada.
    const respostas = await Promise.all([
      banco.from("profiles").update({ name: texto("nome"), phone: telefone || null }).eq("id", usuario!).select("id"),
      anunciante
        ? banco.from("advertisers")
            .update({ business_name: texto("negocio"), whatsapp, contact_email: texto("contato") || null })
            .eq("id", anunciante.id).select("id")
        : { error: null, data: [null] },
    ]);
    setEnviando(false);
    if (respostas.some((r) => r.error || r.data?.length !== 1)) setErro("Não conseguimos salvar tudo. Recarregue a página, confira os dados e tente de novo.");
    else setSalvo(true);
  }

  return (
    <>
    {!bloqueada && conta.role !== "advertiser" && (
      <p className="mb-10 flex flex-wrap gap-3">
        {conta.role !== "editor" && <Link className={botaoEscuro} href="/admin">Aprovar anúncios e ver denúncias</Link>}
        {conta.role !== "operator" && <Link className={botaoEscuro} href="/admin/guia">Editar o guia turístico</Link>}
        <Link className={botaoEscuro} href="/admin/avaliacoes">Aprovar avaliações do guia{pendentes > 0 && ` (${pendentes})`}</Link>
      </p>
    )}
    {!bloqueada && anunciante && <MeusAnuncios anunciante={anunciante.id} />}
    <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
      <section>
        <h2 className="mb-5 text-2xl font-semibold">Seus dados</h2>
        {bloqueada ? (
          <div className={formulario}>
            <Aviso tipo="erro">Sua conta está suspensa ou bloqueada. <a className={linkTexto} href={linkWhatsApp("Olá! Minha conta no Aluga Porto está bloqueada e preciso de ajuda.")}>Fale com a gente pelo WhatsApp</a>.</Aviso>
          </div>
        ) : (
          <form method="post" onSubmit={salvar} className={formulario}>
            {erro && <Aviso tipo="erro">{erro}</Aviso>}
            {salvo && <Aviso tipo="ok">Dados salvos.</Aviso>}
            <Campo rotulo="Seu nome ou razão social" name="nome" autoComplete="name" defaultValue={conta.name} minLength={2} maxLength={120} required />
            {anunciante && (
              <>
                <Campo rotulo="Nome comercial" name="negocio" autoComplete="organization" defaultValue={anunciante.business_name} minLength={2} maxLength={120} required />
                <Campo rotulo="WhatsApp com DDD" name="whatsapp" type="tel" defaultValue={mostrarTelefone(anunciante.whatsapp)} required />
                <Campo rotulo="E-mail de contato" name="contato" type="email" defaultValue={anunciante.contact_email ?? ""} maxLength={254} />
              </>
            )}
            <Campo rotulo="Outro telefone (opcional)" name="telefone" type="tel" defaultValue={mostrarTelefone(conta.phone)} />
            <Enviar enviando={enviando}>Salvar dados</Enviar>
          </form>
        )}
      </section>
      <aside className="space-y-8 text-lg">
        <section>
          <h2 className="text-2xl font-semibold">Sua conta</h2>
          <p className="mt-3 break-words">{sessao.user.email}</p>
          <p>Acesso: {papeis[conta.role]}</p>
          {!bloqueada && <p className="mt-3"><Link className={linkTexto} href="/conta/nova-senha">Trocar senha</Link></p>}
        </section>
        <p><a className={linkTexto} href={linkWhatsApp("Olá! Tenho uma conta de anunciante no Aluga Porto e preciso de ajuda.")}>Pedir ajuda pelo WhatsApp</a></p>
        {sair}
      </aside>
    </div>
    </>
  );
}

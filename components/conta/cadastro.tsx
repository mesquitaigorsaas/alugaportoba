"use client";

import Link from "next/link";
import { useState } from "react";
import { enderecoDoSite, lerTelefone, SENHA_MINIMA, supabase, traduzirErro, VERSAO_TERMOS } from "@/lib/supabase";
import { AindaFechado, Aviso, Campo, Enviar, formulario, linkTexto } from "./comum";

export function Cadastro() {
  const [erro, setErro] = useState("");
  const [enviadoPara, setEnviadoPara] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (!supabase) return <AindaFechado />;
  const auth = supabase.auth;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    const whatsapp = lerTelefone(texto("whatsapp"));
    const telefone = texto("telefone") ? lerTelefone(texto("telefone")) : "";
    if (!whatsapp || telefone === null) {
      setErro("Confira o WhatsApp e o telefone. Use o DDD, como em (73) 99999-9999.");
      return;
    }
    setErro("");
    setEnviando(true);
    const { error } = await auth.signUp({
      email: texto("email"),
      password: String(dados.get("senha")),
      options: {
        emailRedirectTo: enderecoDoSite("/conta/"),
        data: {
          name: texto("nome"),
          business_name: texto("negocio"),
          whatsapp,
          phone: telefone,
          terms_version: VERSAO_TERMOS,
        },
      },
    });
    setEnviando(false);
    if (error) setErro(traduzirErro(error));
    else setEnviadoPara(texto("email"));
  }

  if (enviadoPara) {
    return (
      <div className={formulario}>
        <Aviso tipo="ok">
          <h2 className="text-2xl font-semibold">Confira seu e-mail</h2>
          <p className="mt-2">Enviamos um link para <strong className="break-words">{enviadoPara}</strong>. Abra a mensagem para confirmar sua conta. Se não encontrar, olhe a caixa de spam.</p>
        </Aviso>
        <p>Já tinha uma conta com este e-mail? <Link className={linkTexto} href="/conta/entrar">Entre</Link> ou <Link className={linkTexto} href="/conta/recuperar">recupere a senha</Link>.</p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={enviar} className={formulario}>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <Campo rotulo="Seu nome ou razão social" name="nome" autoComplete="name" minLength={2} maxLength={120} required />
      <Campo rotulo="Nome comercial" name="negocio" autoComplete="organization" minLength={2} maxLength={120} required ajuda="O nome da pousada, do imóvel ou da administradora." />
      <Campo rotulo="WhatsApp com DDD" name="whatsapp" type="tel" autoComplete="tel-national" required />
      <Campo rotulo="Outro telefone (opcional)" name="telefone" type="tel" />
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Crie uma senha" name="senha" type="password" autoComplete="new-password" minLength={SENHA_MINIMA} required ajuda={`Pelo menos ${SENHA_MINIMA} caracteres.`} />
      <label className="flex items-start gap-3">
        <input type="checkbox" name="termos" required className="mt-1 size-5 shrink-0" />
        <span>Li e aceito os <Link className={linkTexto} href="/termos" target="_blank">termos de uso</Link> e a <Link className={linkTexto} href="/privacidade" target="_blank">política de privacidade</Link>.</span>
      </label>
      <Enviar enviando={enviando}>Criar conta</Enviar>
      <p>Já tem conta? <Link className={linkTexto} href="/conta/entrar">Entrar</Link></p>
    </form>
  );
}

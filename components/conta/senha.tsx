"use client";

import Link from "next/link";
import { useState } from "react";
import { enderecoDoSite, SENHA_MINIMA, supabase, traduzirErro } from "@/lib/supabase";
import { botaoEscuro } from "../blocos";
import { AindaFechado, Aviso, Campo, Enviar, formulario, linkTexto, useSessao } from "./comum";

export function Recuperar() {
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (!supabase) return <AindaFechado />;
  const auth = supabase.auth;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    setErro("");
    setEnviando(true);
    const { error } = await auth.resetPasswordForEmail(email, { redirectTo: enderecoDoSite("/conta/nova-senha/") });
    setEnviando(false);
    if (error) setErro(traduzirErro(error));
    else setEnviado(true);
  }

  if (enviado) {
    return (
      <div className={formulario}>
        <Aviso tipo="ok">Se este e-mail tiver cadastro, você vai receber um link para criar outra senha. Confira também a caixa de spam.</Aviso>
        <p><Link className={linkTexto} href="/conta/entrar">Voltar para entrar</Link></p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={enviar} className={formulario}>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <Campo rotulo="E-mail da sua conta" name="email" type="email" autoComplete="email" required />
      <Enviar enviando={enviando}>Receber link</Enviar>
      <p><Link className={linkTexto} href="/conta/entrar">Voltar para entrar</Link></p>
    </form>
  );
}

export function NovaSenha() {
  const sessao = useSessao();
  const [erro, setErro] = useState("");
  const [pronto, setPronto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (!supabase) return <AindaFechado />;
  const auth = supabase.auth;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const senha = String(dados.get("senha"));
    if (senha !== String(dados.get("repetir"))) {
      setErro("As duas senhas estão diferentes.");
      return;
    }
    setErro("");
    setEnviando(true);
    const { error } = await auth.updateUser({ password: senha });
    // Quem estava conectado com a senha antiga em outro aparelho sai da conta.
    if (!error) await auth.signOut({ scope: "others" });
    setEnviando(false);
    if (error) setErro(traduzirErro(error));
    else setPronto(true);
  }

  if (sessao === undefined) return <p role="status" className="text-lg">Verificando seu link…</p>;

  if (pronto) {
    return (
      <div className={formulario}>
        <Aviso tipo="ok">Sua senha foi alterada.</Aviso>
        <Link className={botaoEscuro} href="/conta">Ir para minha conta</Link>
      </div>
    );
  }

  if (!sessao) {
    return (
      <div className={formulario}>
        <Aviso tipo="erro">Este link venceu ou já foi usado.</Aviso>
        <Link className={botaoEscuro} href="/conta/recuperar">Pedir outro link</Link>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={enviar} className={formulario}>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <Campo rotulo="Nova senha" name="senha" type="password" autoComplete="new-password" minLength={SENHA_MINIMA} required ajuda={`Pelo menos ${SENHA_MINIMA} caracteres.`} />
      <Campo rotulo="Repita a nova senha" name="repetir" type="password" autoComplete="new-password" minLength={SENHA_MINIMA} required />
      <Enviar enviando={enviando}>Salvar senha</Enviar>
    </form>
  );
}

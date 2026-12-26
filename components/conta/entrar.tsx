"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { enderecoDoSite, erroNoLink, supabase, traduzirErro } from "@/lib/supabase";
import { AindaFechado, Aviso, Campo, Enviar, formulario, linkTexto, useSessao } from "./comum";

export function Entrar() {
  const router = useRouter();
  const sessao = useSessao();
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [semConfirmar, setSemConfirmar] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (sessao) router.replace("/conta");
  }, [sessao, router]);

  if (!supabase) return <AindaFechado />;
  const auth = supabase.auth;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const email = String(dados.get("email")).trim();
    setErro("");
    setAviso("");
    setSemConfirmar("");
    setEnviando(true);
    const { error } = await auth.signInWithPassword({ email, password: String(dados.get("senha")) });
    setEnviando(false);
    if (!error) return;
    setErro(traduzirErro(error));
    if (error.code === "email_not_confirmed") setSemConfirmar(email);
  }

  async function reenviar() {
    setEnviando(true);
    const { error } = await auth.resend({
      type: "signup",
      email: semConfirmar,
      options: { emailRedirectTo: enderecoDoSite("/conta/") },
    });
    setEnviando(false);
    setErro(error ? traduzirErro(error) : "");
    if (!error) setAviso("Enviamos outro link de confirmação. Confira também a caixa de spam.");
  }

  return (
    <form method="post" onSubmit={enviar} className={formulario}>
      {sessao === null && erroNoLink && !erro && !aviso && (
        <Aviso tipo="erro">Este link venceu ou já foi usado. Entre com sua senha para receber outro.</Aviso>
      )}
      {erro && (
        <Aviso tipo="erro">
          <p>{erro}</p>
          {semConfirmar && (
            <button type="button" onClick={reenviar} disabled={enviando} className={`mt-2 min-h-11 ${linkTexto}`}>
              Enviar outro link
            </button>
          )}
        </Aviso>
      )}
      {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      <Enviar enviando={enviando}>Entrar</Enviar>
      <p><Link className={linkTexto} href="/conta/recuperar">Esqueci minha senha</Link></p>
      <p>Ainda não tem conta? <Link className={linkTexto} href="/conta/cadastro">Criar conta de anunciante</Link></p>
    </form>
  );
}

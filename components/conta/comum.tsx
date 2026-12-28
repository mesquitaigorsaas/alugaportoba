"use client";

import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { linkWhatsApp } from "@/lib/site";
import { enderecoDoSite, supabase } from "@/lib/supabase";
import { botaoEscuro } from "../blocos";

/** undefined enquanto verifica, null sem sessão. */
export function useSessao() {
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return sessao;
}

/** Encerra a conta neste aparelho e volta ao início, recarregando para não deixar dados na tela. */
export function BotaoSair({ className, children = "Sair" }: { className: string; children?: React.ReactNode }) {
  const [falhou, setFalhou] = useState(false);
  async function sair() {
    const { error } = (await supabase?.auth.signOut({ scope: "local" })) ?? { error: null };
    if (error) setFalhou(true);
    else window.location.assign(enderecoDoSite("/"));
  }
  return <button type="button" className={className} onClick={sair}>{falhou ? "Não saiu, tente de novo" : children}</button>;
}

export function Campo({ rotulo, ajuda, ...props }: { rotulo: string; ajuda?: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-semibold">{rotulo}</label>
      <input
        id={id}
        aria-describedby={ajuda ? `${id}-ajuda` : undefined}
        className="mt-1.5 block min-h-12 w-full rounded-lg border border-tinta/40 bg-white px-4 text-lg"
        {...props}
      />
      {ajuda && <p id={`${id}-ajuda`} className="mt-1 text-base text-tinta/80">{ajuda}</p>}
    </div>
  );
}

export function Aviso({ tipo, children }: { tipo: "erro" | "ok"; children: React.ReactNode }) {
  return (
    <div
      role={tipo === "erro" ? "alert" : "status"}
      className={`rounded-lg border-l-4 p-4 ${tipo === "erro" ? "border-red-700 bg-red-50" : "border-mar bg-mar-claro"}`}
    >
      {children}
    </div>
  );
}

export function Enviar({ enviando, children }: { enviando: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={enviando} className={`${botaoEscuro} w-full disabled:opacity-60 sm:w-auto`}>
      {enviando ? "Aguarde…" : children}
    </button>
  );
}

export function AindaFechado() {
  return (
    <div className="max-w-md space-y-4 text-lg">
      <p>O acesso dos anunciantes ainda não está aberto. Quem quiser anunciar pode falar com a gente pelo WhatsApp.</p>
      <a className={botaoEscuro} href={linkWhatsApp("Olá! Quero anunciar minha hospedagem no Aluga Porto.")}>Falar no WhatsApp</a>
    </div>
  );
}

export function SoEquipe({ children = "Esta página é só para a equipe do Aluga Porto." }: { children?: React.ReactNode }) {
  return <div className="space-y-5 text-lg"><p>{children}</p><Link href="/conta" className={botaoEscuro}>Ir para minha conta</Link></div>;
}

export const linkTexto = "font-semibold text-mar underline";
export const formulario = "max-w-md space-y-5 text-lg";

type Acesso = {
  role: "advertiser" | "editor" | "operator" | "admin";
  status: string;
  advertisers: { id: string; status: string } | null;
};

/** Papel e cadastro da sessão. Sem sessão, leva para a entrada. */
export function useAcesso() {
  const router = useRouter();
  const sessao = useSessao();
  const usuario = sessao?.user.id;
  const [acesso, setAcesso] = useState<Acesso | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (sessao === null) router.replace("/conta/entrar");
  }, [sessao, router]);

  useEffect(() => {
    if (!supabase || !usuario) return;
    let ativo = true;
    supabase.from("profiles").select("role, status, advertisers(id, status)").eq("id", usuario).single<Acesso>()
      .then(({ data, error }) => {
        if (!ativo) return;
        setAcesso(data);
        setFalhou(Boolean(error));
      });
    return () => { ativo = false; };
  }, [usuario]);

  const ativa = acesso?.status === "active";
  return {
    carregando: !acesso && !falhou,
    falhou,
    usuario,
    papel: ativa && acesso ? acesso.role : null,
    principal: ativa && acesso?.role === "admin",
    equipe: ativa && (acesso?.role === "admin" || acesso?.role === "operator"),
    editor: ativa && (acesso?.role === "admin" || acesso?.role === "editor"),
    anunciante: ativa && acesso?.advertisers?.status === "active" ? acesso.advertisers.id : null,
  };
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import logo from "@/public/marca/logo.png";
import { menu } from "@/lib/site";
import { BotaoSair, useSessao } from "./conta/comum";

export function Cabecalho() {
  const [aberto, setAberto] = useState(false);
  const logado = Boolean(useSessao());
  const fechar = () => setAberto(false);

  return (
    <header className="sticky top-0 z-20 border-b border-tinta/10 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3 sm:px-6">
        <Link href="/" onClick={fechar}>
          <Image src={logo} alt="Aluga Porto, Litoral Sul da Bahia" priority className="h-auto w-40 sm:w-48" />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-4 font-medium whitespace-nowrap lg:flex xl:gap-6">
          {menu.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-mar hover:underline hover:underline-offset-8">
              {item.nome}
            </Link>
          ))}
          <Link href="/anuncie" className="rounded-lg bg-sol px-4 py-2.5 font-semibold hover:bg-tinta hover:text-white">
            Anuncie aqui
          </Link>
          <Link href="/conta" className="hover:text-mar hover:underline hover:underline-offset-8">{logado ? "Minha conta" : "Entrar"}</Link>
          {logado && <BotaoSair className="cursor-pointer hover:text-mar hover:underline hover:underline-offset-8" />}
        </nav>

        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="menu-celular"
          onClick={() => setAberto(!aberto)}
          className="min-h-11 rounded-lg border border-tinta/30 px-4 font-semibold lg:hidden"
        >
          {aberto ? "Fechar" : "Menu"}
        </button>
      </div>

      {aberto && (
        <nav id="menu-celular" aria-label="Principal" className="border-t border-tinta/10 px-4 pb-5 lg:hidden">
          {menu.map((item) => (
            <Link key={item.href} href={item.href} onClick={fechar} className="block border-b border-tinta/10 py-3.5 text-lg font-medium">
              {item.nome}
            </Link>
          ))}
          <Link href="/anuncie" onClick={fechar} className="mt-4 block rounded-lg bg-sol px-4 py-3.5 text-center text-lg font-semibold">
            Anuncie aqui
          </Link>
          <Link href="/conta" onClick={fechar} className="mt-3 block rounded-lg border border-tinta/30 px-4 py-3.5 text-center text-lg font-semibold">
            {logado ? "Minha conta" : "Entrar"}
          </Link>
          {logado && <BotaoSair className="mt-3 block w-full rounded-lg border border-tinta/30 px-4 py-3.5 text-center text-lg font-semibold" />}
        </nav>
      )}
    </header>
  );
}

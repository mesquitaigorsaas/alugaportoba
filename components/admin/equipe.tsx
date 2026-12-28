"use client";

import { useCallback, useEffect, useState } from "react";
import { papeis, type Papel, type SituacaoConta } from "@/lib/admin";
import { supabase } from "@/lib/supabase";
import { botaoLinha } from "../blocos";
import { AindaFechado, Aviso, Campo, SoEquipe, useAcesso } from "../conta/comum";

type Pessoa = { id: string; name: string; email: string; role: Papel; status: SituacaoConta };

const explicacao: [Papel, string][] = [
  ["admin", "faz tudo, incluindo planos e equipe."],
  ["operator", "cuida de anúncios, anunciantes, denúncias e avaliações."],
  ["editor", "cuida do guia, dos destinos e das avaliações."],
];

export function Equipe() {
  const acesso = useAcesso();
  const [email, setEmail] = useState("");
  const [pessoas, setPessoas] = useState<Pessoa[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [recado, setRecado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  const abrir = useCallback(async () => {
    if (!supabase || !acesso.principal) return;
    const { data, error } = await supabase.rpc("admin_team", { search_email: email });
    setPessoas(data as Pessoa[] | null);
    setFalhou(Boolean(error));
  }, [acesso.principal, email]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  if (!supabase) return <AindaFechado />;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (!acesso.carregando && !acesso.principal) return <SoEquipe>Só o administrador principal cuida da equipe.</SoEquipe>;
  if (!pessoas) return <p role="status" className="text-lg">Abrindo…</p>;

  async function mudar(e: React.FormEvent<HTMLFormElement>, p: Pessoa) {
    e.preventDefault();
    const role = String(new FormData(e.currentTarget).get("papel")) as Papel;
    if (role === p.role) return;
    if (!window.confirm(`Mudar o acesso de ${p.name} (${p.email}) para “${papeis[role]}”?`)) return;
    setOcupado(true);
    const { data, error } = await supabase!.from("profiles").update({ role }).eq("id", p.id).select("id");
    await abrir();
    setOcupado(false);
    setRecado(error || data.length !== 1 ? { tipo: "erro", texto: "Não conseguimos mudar o acesso. Tente de novo." }
      : { tipo: "ok", texto: `${p.name}: ${papeis[role].toLowerCase()}.` });
  }

  const achou = pessoas.some((p) => p.email.toLowerCase() === email.toLowerCase());
  return (
    <div className="max-w-3xl space-y-12 text-lg">
      <section>
        <h2 className="text-2xl font-bold">O que cada acesso permite</h2>
        <ul className="mt-3 space-y-1">{explicacao.map(([papel, texto]) => <li key={papel}><strong>{papeis[papel]}:</strong> {texto}</li>)}</ul>
      </section>
      <section>
        <h2 className="text-2xl font-bold">Dar acesso a alguém</h2>
        <form onSubmit={(e) => { e.preventDefault(); setRecado(null); setEmail(String(new FormData(e.currentTarget).get("email")).trim()); }} className="mt-4 max-w-md space-y-4">
          <Campo rotulo="E-mail da conta" name="email" type="email" ajuda="A pessoa precisa criar uma conta no site e confirmar o e-mail antes." required />
          <button type="submit" className={botaoLinha}>Procurar conta</button>
        </form>
        {email && <p role="status" className="mt-4">{achou ? "Conta encontrada. Escolha o acesso na lista." : "Nenhuma conta confirmada com esse e-mail."}</p>}
      </section>
      <section>
        <h2 className="text-2xl font-bold">Pessoas</h2>
        {recado && <div className="mt-4"><Aviso tipo={recado.tipo}>{recado.texto}</Aviso></div>}
        <ul className="mt-4 divide-y divide-tinta/15 border-y border-tinta/15">
          {pessoas.map((p) => (
            <li key={p.id} className="flex flex-wrap items-end justify-between gap-4 py-4">
              <div className="min-w-0">
                <h3 className="font-semibold break-words">{p.name}{p.id === acesso.usuario && " (você)"}</h3>
                <p className="break-words">{p.email}</p>
                <p>{papeis[p.role]}{p.status !== "active" && ", sem acesso no momento"}</p>
              </div>
              {p.id !== acesso.usuario && (
                <form key={p.role} onSubmit={(e) => mudar(e, p)} className="flex flex-wrap items-end gap-3">
                  <label className="font-semibold">Acesso<span className="sr-only"> de {p.name}</span>
                    <select name="papel" defaultValue={p.role} className="mt-1 block min-h-12 max-w-full rounded-lg border border-tinta/40 bg-white px-4 font-normal">
                      {(["advertiser", "editor", "operator", "admin"] as const).map((x) => <option key={x} value={x}>{x === "advertiser" ? "Só anunciante, fora da equipe" : papeis[x]}</option>)}
                    </select>
                  </label>
                  <button type="submit" disabled={ocupado} className={botaoLinha}>Mudar</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

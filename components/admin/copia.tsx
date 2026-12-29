"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { criarZip, type Arquivo } from "@/lib/zip";
import { botaoEscuro } from "../blocos";
import { Aviso } from "../conta/comum";

// Tabelas e a coluna que dá uma ordem fixa, para a leitura em partes não pular nada.
const tabelas: Record<string, string[]> = {
  profiles: ["id"], advertisers: ["id"], destinations: ["id"], tourism_categories: ["id"], beaches: ["id"], attractions: ["id"], articles: ["id"],
  beach_images: ["id"], attraction_images: ["id"], accommodation_categories: ["id"], amenities: ["id"], accommodations: ["id"], accommodation_images: ["id"],
  accommodation_amenities: ["accommodation_id", "amenity_id"], plans: ["id"], subscriptions: ["id"], subscription_payments: ["id"], commercial_settings: ["only_row"],
  reports: ["id"], reviews: ["id"], analytics: ["id"], audit_logs: ["id"],
};
const fotos = [["accommodation_images", "anuncios"], ["beach_images", "turismo"], ["attraction_images", "turismo"]] as const;
const PARTE = 1000;
type Linha = Record<string, unknown>;

async function lerTabela(nome: string) {
  const linhas: Linha[] = [];
  for (;;) {
    let consulta = supabase!.from(nome).select("*").range(linhas.length, linhas.length + PARTE - 1);
    for (const coluna of tabelas[nome]) consulta = consulta.order(coluna);
    const { data, error } = await consulta;
    if (error) throw new Error(`${nome}: ${error.message}`);
    linhas.push(...data);
    if (data.length < PARTE) return linhas;
  }
}

async function montar(avisar: (texto: string) => void) {
  const arquivos: Arquivo[] = [];
  const dados: Record<string, Linha[]> = {};
  for (const nome of Object.keys(tabelas)) {
    avisar(`Lendo os dados (${arquivos.length + 1} de ${Object.keys(tabelas).length})…`);
    dados[nome] = await lerTabela(nome);
    arquivos.push({ nome: `dados/${nome}.json`, dados: new TextEncoder().encode(JSON.stringify(dados[nome], null, 1)) });
  }
  // E-mails de login, para devolver o acesso às contas em uma restauração.
  const contas = await supabase!.rpc("backup_accounts");
  if (contas.error || contas.data.length !== dados.profiles.length) throw new Error(`contas: ${contas.error?.message ?? "lista incompleta"}`);
  arquivos.push({ nome: "dados/contas.json", dados: new TextEncoder().encode(JSON.stringify(contas.data, null, 1)) });
  const caminhos = fotos.flatMap(([tabela, pasta]) => dados[tabela].map((f) => [pasta, String(f.image_url)] as const)).filter(([, c]) => !c.startsWith("/"));
  for (const [i, [pasta, caminho]] of caminhos.entries()) {
    avisar(`Baixando as fotos (${i + 1} de ${caminhos.length})…`);
    const resposta = await fetch(supabase!.storage.from(pasta).getPublicUrl(caminho).data.publicUrl);
    if (!resposta.ok) throw new Error(`foto ${caminho}: ${resposta.status}`);
    arquivos.push({ nome: `fotos/${pasta}/${caminho}`, dados: new Uint8Array(await resposta.arrayBuffer()) });
  }
  return { zip: criarZip(arquivos), fotos: caminhos.length, registros: Object.values(dados).reduce((s, l) => s + l.length, 0) };
}

/** Só o administrador principal lê todas as tabelas; as regras do banco garantem isso. */
export function CopiaDeSeguranca() {
  const [andamento, setAndamento] = useState<string | null>(null);
  const [recado, setRecado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  async function baixar() {
    setRecado(null);
    setAndamento("Começando…");
    try {
      const copia = await montar(setAndamento);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(copia.zip);
      link.download = `aluga-porto-${new Date().toLocaleDateString("sv-SE")}.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
      setRecado({ tipo: "ok", texto: `Cópia pronta: ${copia.registros.toLocaleString("pt-BR")} registros e ${copia.fotos} fotos. Confira o arquivo na pasta de downloads.` });
    } catch (erro) {
      console.error(erro);
      setRecado({ tipo: "erro", texto: "A cópia não ficou completa e nada foi baixado. Confira sua internet e tente de novo." });
    }
    setAndamento(null);
  }

  return (
    <section className="max-w-2xl">
      <h2 className="text-2xl font-bold">Cópia de segurança</h2>
      <p className="mt-3">Baixe os dados e as fotos do site em um arquivo. Faça isso uma vez por semana e guarde em lugar seguro, porque ele traz nomes, telefones e e-mails dos anunciantes. As senhas não entram na cópia.</p>
      <button type="button" onClick={baixar} disabled={andamento !== null} className={`${botaoEscuro} mt-4 disabled:opacity-60`}>Baixar cópia</button>
      <div role="status" className="mt-4">{andamento ?? (recado && <Aviso tipo={recado.tipo}>{recado.texto}</Aviso>)}</div>
    </section>
  );
}

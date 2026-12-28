"use client";

import { useEffect, useState } from "react";
import { lerPreco } from "@/lib/anuncios";
import { CAMPOS_PLANO, periodos, reais, type Plano } from "@/lib/planos";
import { supabase } from "@/lib/supabase";
import { AindaFechado, Aviso, Campo, Enviar, SoEquipe, useAcesso } from "../conta/comum";

export function Planos() {
  const acesso = useAcesso();
  const [planos, setPlanos] = useState<Plano[] | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    if (!supabase || !acesso.principal) return;
    let ativo = true;
    supabase.from("plans").select(CAMPOS_PLANO)
      .order("display_order").overrideTypes<Plano[], { merge: false }>()
      .then(({ data, error }) => {
        if (!ativo) return;
        setPlanos(data);
        setFalhou(Boolean(error));
      });
    return () => { ativo = false; };
  }, [acesso.principal]);

  if (!supabase) return <AindaFechado />;
  if (acesso.falhou || falhou) return <Aviso tipo="erro">Não conseguimos abrir os dados. Recarregue a página.</Aviso>;
  if (!acesso.carregando && !acesso.principal) return <SoEquipe>Só o administrador principal cuida dos planos.</SoEquipe>;
  if (!planos) return <p role="status" className="text-lg">Abrindo…</p>;

  return (
    <div className="text-lg">
      <p className="max-w-2xl">Preços, oferta e benefícios aparecem na página inicial assim que você salva. Os limites valem na hora de publicar e de enviar fotos. O que já está no ar não sai por causa de uma mudança aqui.</p>
      <div className="mt-10 grid gap-14 lg:grid-cols-2">{planos.map((p) => <Formulario key={p.id} inicial={p} />)}</div>
    </div>
  );
}

function Formulario({ inicial }: { inicial: Plano }) {
  const [p, setP] = useState(inicial);
  const [recado, setRecado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    const [tri, sem, anual] = periodos.map((x) => lerPreco(texto(x.campo)));
    if (tri === null || sem === null || anual === null) {
      setRecado({ tipo: "erro", texto: "Confira os preços. Use só números, como 99,90." });
      return;
    }
    const linha = {
      price_quarterly: tri, price_semiannual: sem, price_annual: anual,
      listing_limit: Number(texto("anuncios")), image_limit: Number(texto("fotos")),
      tagline: texto("frase") || null, offer: texto("oferta") || null,
      benefits: texto("beneficios").split("\n").map((b) => b.trim()).filter(Boolean),
    };
    setRecado(null);
    setEnviando(true);
    const { data, error } = await supabase!.from("plans").update(linha).eq("id", p.id).select("id");
    setEnviando(false);
    if (error || data.length !== 1) setRecado({ tipo: "erro", texto: "Não conseguimos salvar. Tente de novo." });
    else {
      setP({ ...p, ...linha });
      setRecado({ tipo: "ok", texto: `Plano ${p.name} salvo.` });
    }
  }

  return (
    <form method="post" onSubmit={salvar} aria-label={`Plano ${p.name}`} className="space-y-5">
      <h2 className="text-3xl font-bold">{p.name}</h2>
      <div className="grid gap-5 sm:grid-cols-3">
        {periodos.map((x) => (
          <Campo key={x.campo} rotulo={`${x.nome} (R$)`} name={x.campo} inputMode="decimal" required
            defaultValue={Number(p[x.campo]).toFixed(2).replace(".", ",")} ajuda={`${reais(Number(p[x.campo]) / x.meses)} por mês`} />
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="Limite de anúncios" name="anuncios" type="number" min={1} max={100} defaultValue={p.listing_limit ?? 1} required />
        <Campo rotulo="Limite de fotos por anúncio" name="fotos" type="number" min={1} max={15} defaultValue={p.image_limit ?? 15} required />
      </div>
      <Campo rotulo="Frase de apresentação" name="frase" maxLength={120} defaultValue={p.tagline ?? ""} />
      <Campo rotulo="Oferta (opcional)" name="oferta" maxLength={120} defaultValue={p.offer ?? ""} ajuda="Aparece em destaque no cartão. Apague quando a oferta acabar." />
      <label className="block font-semibold">Benefícios, um por linha
        <textarea name="beneficios" rows={6} defaultValue={p.benefits.join("\n")} className="mt-1.5 block w-full rounded-lg border border-tinta/40 bg-white p-3 font-normal" />
      </label>
      {recado && <Aviso tipo={recado.tipo}>{recado.texto}</Aviso>}
      <Enviar enviando={enviando}>Salvar {p.name}</Enviar>
    </form>
  );
}

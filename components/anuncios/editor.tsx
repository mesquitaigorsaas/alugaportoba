"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";
import { CAMPOS_ANUNCIO, criarSlug, lerPreco, linkDoAnuncio, situacoes, type Anuncio, type Comodidade, type Item, type Situacao, type TipoPreco } from "@/lib/anuncios";
import { gruposDeItens } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { botaoEscuro, botaoLinha } from "../blocos";
import { AindaFechado, Aviso, Campo, Enviar, linkTexto, useAcesso } from "../conta/comum";
import { Fotos } from "./fotos";

const caixa = "mt-1.5 block min-h-12 w-full rounded-lg border border-tinta/40 bg-white px-4 text-lg";

function Escolha({ rotulo, children, ...props }: { rotulo: string } & React.ComponentProps<"select">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-semibold">{rotulo}</label>
      <select id={id} className={caixa} {...props}>{children}</select>
    </div>
  );
}

type Listas = { destinos: Item[]; tipos: Item[]; comodidades: Comodidade[] };

export function EditorAnuncio() {
  const busca = useSearchParams();
  const id = busca.get("id");
  const router = useRouter();
  const acesso = useAcesso();
  const [listas, setListas] = useState<Listas | null>(null);
  const [anuncio, setAnuncio] = useState<Anuncio | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [tipoPreco, setTipoPreco] = useState<TipoPreco | null>(null);
  // A equipe também cria anúncios em nome de um anunciante.
  const dono = (acesso.equipe && busca.get("anunciante")) || acesso.anunciante;
  const pode = acesso.equipe || acesso.anunciante !== null;

  useEffect(() => {
    if (!supabase) return;
    let ativo = true;
    // A equipe também enxerga o que não está publicado; aqui entram só as opções em uso.
    const lista = <T,>(tabela: string, campos = "id, name, slug") => supabase!.from(tabela).select(campos)
      .eq("status", "published").order("display_order").overrideTypes<T[], { merge: false }>();
    Promise.all([
      lista<Item>("destinations"),
      lista<Item>("accommodation_categories"),
      lista<Comodidade>("amenities", "id, name, slug, kind"),
    ]).then(([d, c, a]) => {
      if (!ativo) return;
      if (d.data && c.data && a.data) setListas({ destinos: d.data, tipos: c.data, comodidades: a.data });
      else setFalhou(true);
    });
    return () => { ativo = false; };
  }, []);

  const abrir = useCallback(async () => {
    if (!supabase || !id || !pode) return;
    const { data, error } = await supabase.from("accommodations").select(CAMPOS_ANUNCIO).eq("id", id).maybeSingle<Anuncio>();
    if (error || !data) setFalhou(true);
    else setAnuncio(data);
  }, [id, pode]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- o estado só muda depois da resposta do banco
  useEffect(() => { void abrir(); }, [abrir]);

  if (!supabase) return <AindaFechado />;
  const banco = supabase;
  const voltar = (
    <p className="mt-6">
      {acesso.equipe
        ? <Link className={linkTexto} href="/admin/anuncios">Voltar para os anúncios</Link>
        : <Link className={linkTexto} href="/conta">Voltar para minha conta</Link>}
    </p>
  );
  if (falhou || acesso.falhou) return <><Aviso tipo="erro">Não conseguimos abrir este anúncio. Recarregue a página.</Aviso>{voltar}</>;
  const atual = id ? anuncio : null;
  if (acesso.carregando || !listas || (pode && id && atual?.id !== id)) return <p role="status" className="text-lg">Abrindo…</p>;
  if (!pode || (!id && !dono)) return <><Aviso tipo="erro">Sua conta não pode criar anúncios agora. Fale com a gente pelo WhatsApp.</Aviso>{voltar}</>;
  if (atual?.status === "suspended" && !acesso.equipe) {
    return <><Aviso tipo="erro">Este anúncio está suspenso e não pode ser editado. {atual.review_note}</Aviso>{voltar}</>;
  }
  const preco = tipoPreco ?? atual?.price_type ?? "nightly";

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const texto = (nome: string) => String(dados.get(nome) ?? "").trim();
    const numero = (nome: string) => (texto(nome) ? Number(texto(nome)) : null);
    const valor = preco === "on_request" ? null : lerPreco(texto("preco"));
    setAviso("");
    if (preco !== "on_request" && valor === null) {
      setErro("Confira o preço da diária. Use só números, como 250 ou 250,00.");
      return;
    }
    setErro("");
    setEnviando(true);
    const linha = {
      title: texto("titulo"), destination_id: texto("destino"), category_id: texto("tipo"),
      description: texto("descricao") || null, address: texto("endereco") || null,
      guest_capacity: numero("hospedes"), bedrooms: numero("quartos"), bathrooms: numero("banheiros"),
      price_type: preco, nightly_price: valor,
    };
    // O endereço da página não muda ao editar. Se já existir outro igual no destino, ganha um final próprio.
    const base = atual?.slug ?? criarSlug(linha.title);
    let salvo: { id: string } | undefined;
    for (const slug of [base, `${base}-${crypto.randomUUID().slice(0, 6)}`]) {
      const { data, error } = atual
        ? await banco.from("accommodations").update({ ...linha, slug }).eq("id", atual.id).select("id")
        : await banco.from("accommodations").insert({ ...linha, slug, advertiser_id: dono }).select("id");
      salvo = data?.[0];
      if (error?.code !== "23505") break;
    }
    if (!salvo) {
      setEnviando(false);
      setErro("Não conseguimos salvar. Recarregue a página, confira os dados e tente de novo.");
      return;
    }
    const marcadas = dados.getAll("comodidades").map(String);
    const antes = atual?.amenities.map((c) => c.id) ?? [];
    const novas = marcadas.filter((c) => !antes.includes(c));
    const saem = antes.filter((c) => !marcadas.includes(c));
    const respostas = await Promise.all([
      novas.length ? banco.from("accommodation_amenities").insert(novas.map((c) => ({ accommodation_id: salvo.id, amenity_id: c }))) : null,
      saem.length ? banco.from("accommodation_amenities").delete().eq("accommodation_id", salvo.id).in("amenity_id", saem) : null,
    ]);
    if (atual) await abrir();
    else router.replace(`/conta/anuncio?id=${salvo.id}`);
    setEnviando(false);
    if (respostas.some((r) => r?.error)) setErro("O anúncio foi salvo, mas as comodidades não. Marque de novo e salve.");
    else setAviso(atual ? "Alterações salvas." : "Rascunho salvo. Agora adicione as fotos.");
  }

  async function mudarSituacao(status: Situacao, certo: string) {
    setErro("");
    setAviso("");
    setEnviando(true);
    const { data, error } = await banco.from("accommodations").update({ status }).eq("id", atual!.id).select("id");
    await abrir();
    setEnviando(false);
    if (error || data.length !== 1) setErro("Não conseguimos mudar a situação do anúncio. Tente de novo.");
    else setAviso(certo);
  }

  const falta = atual ? [
    (atual.description?.length ?? 0) < 40 && "uma descrição com pelo menos 40 letras",
    !atual.address && "o endereço ou a localização aproximada",
    !atual.guest_capacity && "a quantidade de hóspedes",
    atual.accommodation_images.length === 0 && "pelo menos uma foto",
  ].filter((f): f is string => Boolean(f)) : [];

  const avisos = (
    <>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {aviso && <Aviso tipo="ok">{aviso}</Aviso>}
    </>
  );

  return (
    <div className="max-w-2xl space-y-12">
      {atual && (
        <div className="space-y-3 text-lg">
          <p>Situação: <strong>{situacoes[atual.status]}</strong></p>
          {atual.review_note && <Aviso tipo="erro"><strong>Recado da equipe:</strong> {atual.review_note}</Aviso>}
          {atual.status === "published" && !acesso.equipe && <p>Se você mudar título, descrição, endereço, destino, tipo ou fotos, o anúncio sai do ar até ser aprovado de novo. Preço, comodidades e capacidade podem mudar à vontade.</p>}
        </div>
      )}
      <form key={atual ? atual.id : "novo"} method="post" onSubmit={salvar} className="space-y-5 text-lg">
        <h2 className="text-2xl font-semibold">Informações</h2>
        <Campo rotulo="Nome da hospedagem" name="titulo" defaultValue={atual?.title} minLength={3} maxLength={120} required />
        <div className="grid gap-5 sm:grid-cols-2">
          <Escolha rotulo="Destino" name="destino" defaultValue={atual?.destination_id ?? ""} required>
            <option value="" disabled>Escolha</option>
            {listas.destinos.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Escolha>
          <Escolha rotulo="Tipo de hospedagem" name="tipo" defaultValue={atual?.category_id ?? ""} required>
            <option value="" disabled>Escolha</option>
            {listas.tipos.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Escolha>
        </div>
        <label className="block font-semibold">
          Descrição
          <textarea name="descricao" defaultValue={atual?.description ?? ""} maxLength={6000} rows={8} aria-describedby="dica-descricao" className={`${caixa} py-3 font-normal`} />
        </label>
        <p id="dica-descricao" className="-mt-3 text-base">Comece dizendo por que vale a pena ficar aí. Depois, separe por assunto: escreva um título curto em uma linha, como “Café da manhã”, o texto na linha de baixo e deixe uma linha em branco antes do próximo. O site monta as colunas com ícones.</p>
        <Campo rotulo="Endereço ou localização aproximada" name="endereco" defaultValue={atual?.address ?? ""} maxLength={200} ajuda="Aparece para todos. Se preferir, informe só o bairro ou um ponto de referência." />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Campo rotulo="Hóspedes" name="hospedes" type="number" inputMode="numeric" min={1} max={1000} defaultValue={atual?.guest_capacity ?? ""} />
          <Campo rotulo="Quartos" name="quartos" type="number" inputMode="numeric" min={0} max={1000} defaultValue={atual?.bedrooms ?? ""} />
          <Campo rotulo="Banheiros" name="banheiros" type="number" inputMode="numeric" min={0} max={1000} defaultValue={atual?.bathrooms ?? ""} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Escolha rotulo="Como mostrar o preço" name="tipo-preco" value={preco} onChange={(e) => setTipoPreco(e.target.value as TipoPreco)}>
            <option value="nightly">Preço da diária</option>
            <option value="from">A partir de</option>
            <option value="on_request">Sob consulta</option>
          </Escolha>
          {preco !== "on_request" && <Campo rotulo="Diária em reais" name="preco" inputMode="decimal" defaultValue={atual?.nightly_price?.toString().replace(".", ",") ?? ""} required />}
        </div>
        {gruposDeItens.map((g) => (
          <fieldset key={g.tipo}>
            <legend className="font-semibold">{g.nome}</legend>
            <div className="mt-2 grid gap-x-5 sm:grid-cols-2">
              {listas.comodidades.filter((c) => c.kind === g.tipo).map((c) => (
                <label key={c.id} className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" name="comodidades" value={c.id} defaultChecked={atual?.amenities.some((x) => x.id === c.id)} className="size-5 accent-mar" />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {avisos}
        <Enviar enviando={enviando}>{atual ? "Salvar alterações" : "Salvar rascunho"}</Enviar>
      </form>
      {atual && (
        <>
          <Fotos anuncio={atual.id} fotos={atual.accommodation_images} aoMudar={abrir} />
          <section className="space-y-4 text-lg">
            <h2 className="text-2xl font-semibold">Publicação</h2>
            {(atual.status === "draft" || atual.status === "archived") && (falta.length > 0
              ? <div><p>Para enviar, falta preencher e salvar:</p><ul className="mt-2 list-disc pl-6">{falta.map((f) => <li key={f}>{f}</li>)}</ul></div>
              : <p>Está tudo pronto. A equipe confere o anúncio antes de ele aparecer no site.</p>)}
            {atual.status === "pending" && <p>A equipe vai conferir o anúncio. Você pode continuar editando enquanto isso.</p>}
            {atual.status === "published" && <p>Seu anúncio está no ar.</p>}
            {avisos}
            <div className="flex flex-wrap gap-3">
              {(atual.status === "draft" || atual.status === "archived") && (
                <button type="button" disabled={enviando || falta.length > 0} onClick={() => mudarSituacao("pending", "Anúncio enviado para aprovação.")} className={`${botaoEscuro} disabled:opacity-50`}>Enviar para aprovação</button>
              )}
              <Link href={linkDoAnuncio(atual)} className={botaoLinha}>Ver como fica</Link>
              {atual.status !== "archived" && (
                <button type="button" disabled={enviando} onClick={() => window.confirm("Arquivar este anúncio? Ele sai do site, e você pode enviar de novo depois.") && mudarSituacao("archived", "Anúncio arquivado.")} className={botaoLinha}>Arquivar</button>
              )}
            </div>
          </section>
        </>
      )}
      {voltar}
    </div>
  );
}

import type { Metadata } from "next";

/** Endereço completo do site, com a subpasta quando houver. Sem barra no fim. */
export const SITE = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Só vira verdade na publicação oficial (Etapa 10). Até lá o site fica fora do Google. */
export const NO_AR = process.env.SITE_NO_AR === "1";

export const absoluto = (caminho: string) => /^https?:/.test(caminho) ? caminho : `${SITE}${caminho}`;

/** Corta no fim de uma palavra, no tamanho que o Google mostra. */
export function resumir(texto: string | null | undefined, limite = 155) {
  const t = (texto ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= limite) return t;
  return `${t.slice(0, limite - 1).replace(/\s+\S*$/, "").replace(/[,.;:]$/, "")}…`;
}

type Pagina = { titulo?: string; descricao: string; caminho: string; imagem?: string; alt?: string; fora?: boolean };

/** Título, descrição, endereço oficial e cartão de compartilhamento de uma página. */
export function dadosDaPagina({ titulo, descricao, caminho, imagem = "/compartilhar.jpg", alt = "Aluga Porto, Litoral Sul da Bahia", fora }: Pagina): Metadata {
  const url = absoluto(caminho);
  const nome = titulo ? `${titulo} | Aluga Porto` : "Aluga Porto | Hospedagens no Litoral Sul da Bahia";
  return {
    title: { absolute: nome },
    description: descricao,
    alternates: { canonical: url },
    openGraph: { title: nome, description: descricao, url, siteName: "Aluga Porto", locale: "pt_BR", type: "website", images: [{ url: absoluto(imagem), alt }] },
    twitter: { card: "summary_large_image" },
    ...(fora && { robots: { index: false, follow: true } }),
  };
}

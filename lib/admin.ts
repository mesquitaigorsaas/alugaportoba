import type { Situacao } from "./anuncios";

export type Papel = "advertiser" | "editor" | "operator" | "admin";
export type SituacaoConta = "active" | "suspended" | "blocked";

export const papeis: Record<Papel, string> = {
  advertiser: "Anunciante",
  editor: "Editor de conteúdo",
  operator: "Administrador operacional",
  admin: "Administrador principal",
};

export const situacoesDaConta: Record<SituacaoConta, string> = { active: "Ativo", suspended: "Suspenso", blocked: "Bloqueado" };

type Grupo = { name: string; total: number; published: number };
/** Resposta de admin_summary: cada papel só conta o que pode ver. */
export type Numeros = {
  listings: Partial<Record<Situacao, number>>;
  advertisers: number;
  advertisers_active: number;
  reports_open: number;
  reviews_pending: number;
  guide_drafts: number;
  views_30d: number;
  clicks_30d: number;
  subscriptions_active: number;
  subscriptions_expired: number;
  subscriptions_ending: number;
  payments_pending: number;
  by_destination: Grupo[];
  by_category: Grupo[];
};

export function contarPendencias(n: Numeros) {
  return (n.listings.pending ?? 0) + n.reports_open + n.reviews_pending + n.payments_pending;
}

export const partes: { href: string; nome: string; papeis: Papel[] }[] = [
  { href: "/admin", nome: "Resumo", papeis: ["admin", "operator", "editor"] },
  { href: "/admin/anuncios", nome: "Anúncios", papeis: ["admin", "operator"] },
  { href: "/admin/anunciantes", nome: "Anunciantes", papeis: ["admin", "operator"] },
  { href: "/admin/assinaturas", nome: "Assinaturas", papeis: ["admin", "operator"] },
  { href: "/admin/guia", nome: "Guia turístico", papeis: ["admin", "editor"] },
  { href: "/admin/avaliacoes", nome: "Avaliações", papeis: ["admin", "operator", "editor"] },
  { href: "/admin/destinos", nome: "Destinos", papeis: ["admin", "editor"] },
  { href: "/admin/planos", nome: "Planos", papeis: ["admin"] },
  { href: "/admin/equipe", nome: "Equipe", papeis: ["admin"] },
];

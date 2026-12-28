export type Plano = {
  id: string; name: string; price_quarterly: number; price_semiannual: number; price_annual: number;
  listing_limit: number | null; image_limit: number | null; tagline: string | null; offer: string | null; benefits: string[];
};

export const CAMPOS_PLANO = "id, name, price_quarterly, price_semiannual, price_annual, listing_limit, image_limit, tagline, offer, benefits";

export const periodos = [
  { campo: "price_quarterly", nome: "Trimestral", porExtenso: "por 3 meses", meses: 3 },
  { campo: "price_semiannual", nome: "Semestral", porExtenso: "por 6 meses", meses: 6 },
  { campo: "price_annual", nome: "Anual", porExtenso: "por 12 meses", meses: 12 },
] as const;

export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

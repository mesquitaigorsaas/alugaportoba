export type Periodo = "trial" | "quarterly" | "semiannual" | "annual";
export type Pagamento = { id: string; amount: number; status: "pending" | "paid" | "overdue" | "refunded"; paid_at: string | null };
export type Assinatura = {
  id: string; period: Periodo; start_date: string; expiration_date: string; listing_limit: number | null;
  status: "active" | "expired" | "cancelled"; payment_status: Pagamento["status"]; created_at: string;
  plans: { name: string; image_limit: number | null; highlight: boolean; display_order: number } | null;
  subscription_payments: Pagamento[];
};
export type Ajustes = { id: string; pix_key: string | null; pix_holder: string | null; trial_days: number; trial_slots: number };

export const CAMPOS_ASSINATURA = "id, period, start_date, expiration_date, listing_limit, status, payment_status, created_at, plans(name, image_limit, highlight, display_order), subscription_payments(id, amount, status, paid_at)";
export const nomesDosPeriodos: Record<Periodo, string> = { trial: "período grátis", quarterly: "trimestral", semiannual: "semestral", annual: "anual" };
const TOLERANCIA = 5;

/** Mesmo dia usado pelo banco: o da Bahia. */
export const hoje = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Bahia" });
export const somarDias = (data: string, dias: number) => new Date(Date.parse(`${data}T00:00:00Z`) + dias * 864e5).toISOString().slice(0, 10);
export const mostrarData = (data: string) => data.slice(0, 10).split("-").reverse().join("/");

export type Momento = "pedido" | "futura" | "em-dia" | "vencendo" | "tolerancia" | "vencida" | "encerrada";
export function momento(a: Pick<Assinatura, "status" | "payment_status" | "start_date" | "expiration_date">, dia = hoje()): Momento {
  if (a.status === "cancelled") return "encerrada";
  if (a.payment_status === "pending") return "pedido";
  if (a.status === "expired" || somarDias(a.expiration_date, TOLERANCIA) < dia) return "vencida";
  if (a.expiration_date < dia) return "tolerancia";
  if (a.start_date > dia) return "futura";
  return a.expiration_date <= somarDias(dia, 7) ? "vencendo" : "em-dia";
}

/** A assinatura que vale hoje, na mesma ordem usada pelo banco. */
export function vigente(lista: Assinatura[], dia = hoje()) {
  return lista.filter((a) => ["em-dia", "vencendo", "tolerancia"].includes(momento(a, dia))).sort((a, b) =>
    Number(b.expiration_date >= dia) - Number(a.expiration_date >= dia)
    || (b.plans?.display_order ?? 0) - (a.plans?.display_order ?? 0)
    || b.expiration_date.localeCompare(a.expiration_date))[0] ?? null;
}

export function verificador(texto: string) {
  let crc = 0xffff;
  for (const letra of texto) {
    crc ^= letra.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Pix copia e cola com o valor já preenchido, no padrão do Banco Central. */
export function pixCopiaECola(p: { chave: string; nome: string; valor: number; codigo: string }) {
  const campo = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, "0")}${valor}`;
  const nome = p.nome.normalize("NFD").replace(/[^\x20-\x7e]/g, "").slice(0, 25);
  const texto = campo("00", "01") + campo("26", campo("00", "br.gov.bcb.pix") + campo("01", p.chave))
    + campo("52", "0000") + campo("53", "986") + campo("54", p.valor.toFixed(2)) + campo("58", "BR")
    + campo("59", nome) + campo("60", "PORTO SEGURO") + campo("62", campo("05", p.codigo.replace(/[^a-zA-Z0-9]/g, "").slice(0, 25))) + "6304";
  return texto + verificador(texto);
}

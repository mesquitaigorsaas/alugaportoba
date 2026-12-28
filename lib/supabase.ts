import { createClient } from "@supabase/supabase-js";

// Endereço e chave pública: podem aparecer no navegador. Quem protege os dados
// são as regras em supabase/migrations. A chave secreta nunca entra no site.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_KEY;

// Lido antes de criar o cliente, que limpa o endereço da página.
export const erroNoLink = typeof window !== "undefined" && window.location.hash.includes("error=");

export const supabase = url && chave ? createClient(url, chave) : null;

export function enderecoDoSite(caminho: string) {
  return `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${caminho}`;
}

export const VERSAO_TERMOS = "minuta-2026-12-28";
export const SENHA_MINIMA = 8;

const mensagens: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Falta confirmar seu e-mail. Abra a mensagem que enviamos e toque no link.",
  email_address_invalid: "Confira o e-mail digitado.",
  email_address_not_authorized: "O cadastro ainda está em teste e só envia e-mail para a equipe do Aluga Porto.",
  weak_password: `Escolha uma senha mais forte, com pelo menos ${SENHA_MINIMA} caracteres.`,
  same_password: "A nova senha precisa ser diferente da atual.",
  over_request_rate_limit: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  over_email_send_rate_limit: "Muitos e-mails enviados em pouco tempo. Tente de novo mais tarde.",
  user_banned: "Esta conta está bloqueada. Fale com a gente pelo WhatsApp.",
};

export function traduzirErro(erro: { code?: string }) {
  return mensagens[erro.code ?? ""] ?? "Não deu certo agora. Confira sua internet e tente de novo.";
}

export function soNumeros(texto: string) {
  return texto.replace(/\D/g, "");
}

export function mostrarTelefone(numero: string | null) {
  const n = (numero ?? "").replace(/^55(?=\d{10,11}$)/, "");
  return n.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}

/** Celular ou fixo com DDD, com ou sem 55 na frente. Devolve null se for inválido. */
export function lerTelefone(texto: string) {
  const n = soNumeros(texto);
  const local = n.length > 11 && n.startsWith("55") ? n.slice(2) : n;
  return /^[1-9]{2}\d{8,9}$/.test(local) ? `55${local}` : null;
}

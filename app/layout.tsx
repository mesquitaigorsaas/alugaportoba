import type { Metadata } from "next";
import { Figtree, Gabarito } from "next/font/google";
import { NO_AR } from "@/lib/seo";
import "./globals.css";

const texto = Figtree({ variable: "--font-texto", subsets: ["latin"] });
const display = Gabarito({ variable: "--font-display", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Aluga Porto | Hospedagens no Litoral Sul da Bahia",
    template: "%s | Aluga Porto",
  },
  description:
    "Hospedagens, praias e passeios em Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva.",
  // Prévia: fora do Google até a publicação oficial (Etapa 10).
  ...(!NO_AR && { robots: { index: false, follow: false } }),
};

// O navegador só aceita programas do próprio site e só conversa com o nosso banco.
const banco = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const regras = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${banco}`,
  `connect-src 'self' ${banco}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${texto.variable} ${display.variable} antialiased`}>
      <head>
        {process.env.NODE_ENV === "production" && <meta httpEquiv="Content-Security-Policy" content={regras} />}
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">{children}</body>
    </html>
  );
}

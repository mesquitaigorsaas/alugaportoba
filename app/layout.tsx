import type { Metadata } from "next";
import { Figtree, Gabarito } from "next/font/google";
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
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${texto.variable} ${display.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans">{children}</body>
    </html>
  );
}

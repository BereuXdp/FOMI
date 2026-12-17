import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { MARCA } from "@/lib/marca";
import "./globals.css";

// fontes no próprio projeto (src/fontes): o deploy não depende de baixar do Google
const moderna = localFont({ src: "../fontes/plus-jakarta-sans.woff2", weight: "200 800", variable: "--f-moderna" });
const classica = localFont({ src: "../fontes/fraunces.woff2", weight: "100 900", variable: "--f-classica" });
const arredondada = localFont({ src: "../fontes/nunito.woff2", weight: "200 1000", variable: "--f-arredondada" });
// títulos: arredondada e gordinha, no clima das letras da logo Fomi
const display = localFont({ src: "../fontes/fredoka.woff2", weight: "300 700", variable: "--f-display" });

export const metadata: Metadata = {
  title: `${MARCA.nome} · Cardápio digital`,
  description: MARCA.slogan,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FF5B35" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${moderna.variable} ${classica.variable} ${arredondada.variable} ${display.variable}`}>
      <body className="fonte-moderna antialiased">{children}</body>
    </html>
  );
}

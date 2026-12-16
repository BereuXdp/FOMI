import type { Metadata, Viewport } from "next";
import { Fraunces, Fredoka, Nunito, Plus_Jakarta_Sans } from "next/font/google";
import { MARCA } from "@/lib/marca";
import "./globals.css";

const moderna = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--f-moderna" });
const classica = Fraunces({ subsets: ["latin"], variable: "--f-classica" });
const arredondada = Nunito({ subsets: ["latin"], variable: "--f-arredondada" });
// títulos: arredondada e gordinha, no clima das letras da logo Fomi
const display = Fredoka({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--f-display" });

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

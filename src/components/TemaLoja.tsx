"use client";

import { familiaFonte, useFonteLoja } from "@/lib/fontes";
import type { Loja } from "@/lib/tipos";

/** Aplica a personalização da loja (cor, fonte, fundo, cantos) em tudo que está dentro. */
export function TemaLoja({ loja, children, className = "" }: { loja: Loja; children: React.ReactNode; className?: string }) {
  const t = loja.tema;
  useFonteLoja(loja.fonte);
  return (
    <div
      style={{ ["--cor" as string]: loja.cor, ...(loja.fonte && { ["--fonte-titulo" as string]: `"${familiaFonte(loja.fonte)}", Georgia, serif` }) }}
      className={`tema-loja fonte-${t.fonte} fundo-${t.fundo} ${t.cantos === "reto" ? "cantos-retos" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

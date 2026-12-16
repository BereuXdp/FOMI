"use client";

import type { Loja } from "@/lib/tipos";

/** Aplica a personalização da loja (cor, fonte, fundo, cantos) em tudo que está dentro. */
export function TemaLoja({ loja, children, className = "" }: { loja: Loja; children: React.ReactNode; className?: string }) {
  const t = loja.tema;
  return (
    <div
      style={{ ["--cor" as string]: loja.cor }}
      className={`tema-loja fonte-${t.fonte} fundo-${t.fundo} ${t.cantos === "reto" ? "cantos-retos" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

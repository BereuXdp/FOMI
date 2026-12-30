"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Aparência do painel, guardada neste navegador. Não muda o cardápio do cliente. */
export type Preferencias = {
  destaque: string; // cor de destaque do painel
  modo: "claro" | "escuro" | "auto"; // modo escuro do painel inteiro
  escuro: boolean; // menu lateral escuro
  recolhido: boolean; // menu lateral só com ícones
  fundo: "creme" | "branco" | "cinza";
  textoGrande: boolean;
  visual: number; // versão do visual em que a preferência foi guardada
  mudar: (p: Partial<Omit<Preferencias, "mudar">>) => void;
};

export const DESTAQUES = ["#D9342B", "#2F9E44", "#0CA678", "#1C7ED6", "#7048E8", "#D6336C", "#1C1A16"];

export const FUNDOS: Record<Preferencias["fundo"], { nome: string; cor: string; linha: string }> = {
  branco: { nome: "Claro", cor: "#f3f3f3", linha: "#dedede" },
  creme: { nome: "Creme", cor: "#f4efe6", linha: "#e6ded0" },
  cinza: { nome: "Cinza", cor: "#eef0f3", linha: "#dde1e6" },
};

const CHAVE = "cardapio-preferencias-v1";

export const usePreferencias = create<Preferencias>()(
  persist(
    (set) => ({
      destaque: "#D9342B",
      modo: "claro",
      escuro: false,
      recolhido: false,
      fundo: "branco",
      textoGrande: false,
      visual: 2,
      mudar: (p) => set(p),
    }),
    {
      name: CHAVE,
      // traz o que já estava salvo na versão anterior do menu
      merge: (salvo, atual) => {
        let antigo = {};
        try { antigo = JSON.parse(localStorage.getItem("cardapio-menu-v1") ?? "{}"); } catch {}
        const r = { ...atual, ...antigo, ...(salvo as object) } as Preferencias;
        // quem estava com o laranja antigo (cor padrão de antes) passa para o vermelho-pimenta
        if (r.destaque?.toLowerCase() === "#ff5b35") r.destaque = "#D9342B";
        // o creme era o padrão até o visual 2: passa para o claro uma vez; quem escolher creme depois fica com ele
        if ((salvo as Partial<Preferencias> | undefined)?.visual !== 2 && r.fundo === "creme") r.fundo = "branco";
        r.visual = 2;
        return r;
      },
    },
  ),
);

/** O painel está escuro agora? "auto" segue o celular ou o computador. */
export function usePainelEscuro() {
  const modo = usePreferencias((s) => s.modo);
  const [sistema, setSistema] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-color-scheme: dark)");
    setSistema(m.matches);
    const ouvir = (e: MediaQueryListEvent) => setSistema(e.matches);
    m.addEventListener("change", ouvir);
    return () => m.removeEventListener("change", ouvir);
  }, []);
  return modo === "escuro" || (modo === "auto" && sistema);
}

/** Texto escuro ou claro, o que ler melhor em cima da cor. */
export function textoSobre(hex: string) {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.22 ? "#1c1a16" : "#ffffff";
}

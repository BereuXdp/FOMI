"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Sessão do dono da loja. No protótipo só guarda o e-mail neste navegador (a senha não é
 * conferida nem guardada). Com o backend, aqui entra o login de verdade.
 */
type Sessao = {
  email: string | null;
  nome: string;
  telefone: string;
  /** quando a senha foi trocada pela última vez (a senha em si não fica guardada no protótipo) */
  senhaTrocadaEm?: number;
  entrar: (email: string) => void;
  sair: () => void;
  atualizar: (p: Partial<Pick<Sessao, "email" | "nome" | "telefone" | "senhaTrocadaEm">>) => void;
};

const CHAVE = "cardapio-sessao-v1";

/** "joao.silva@x.com" → "Joao Silva" */
const nomeDoEmail = (e: string) => e.split("@")[0].split(/[._-]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(" ");

export const useSessao = create<Sessao>()(
  persist(
    (set) => ({
      email: null,
      nome: "",
      telefone: "",
      entrar: (email) => set((s) => ({ email: email.trim().toLowerCase(), nome: s.nome || nomeDoEmail(email) })),
      sair: () => set({ email: null }),
      atualizar: (p) => set(p),
    }),
    { name: CHAVE, partialize: (s) => ({ email: s.email, nome: s.nome, telefone: s.telefone, senhaTrocadaEm: s.senhaTrocadaEm }) },
  ),
);

// Sair em uma aba tira o painel das outras abas também
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === CHAVE) useSessao.persist.rehydrate();
  });
}

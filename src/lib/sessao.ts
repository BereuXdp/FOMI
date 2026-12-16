"use client";

import { create } from "zustand";
import { api } from "./api";

/** Sessão do dono da loja. A sessão é um cookie que o servidor guarda; aqui ficam só os dados da conta. */
type Conta = { email: string; nome: string; telefone: string; senhaTrocadaEm?: number };

type Sessao = {
  email: string | null;
  nome: string;
  telefone: string;
  senhaTrocadaEm?: number;
  /** já perguntou ao servidor quem está logado */
  carregado: boolean;
  carregar: () => Promise<void>;
  entrar: (modo: "entrar" | "criar" | "teste", email?: string, senha?: string) => Promise<{ plano: string }>;
  sair: () => Promise<void>;
  atualizar: (p: Partial<Pick<Conta, "email" | "nome" | "telefone">>) => Promise<void>;
  trocarSenha: (atual: string, nova: string) => Promise<void>;
};

const vazio = { email: null, nome: "", telefone: "", senhaTrocadaEm: undefined };

export const useSessao = create<Sessao>()((set) => ({
  ...vazio,
  carregado: false,
  carregar: async () => {
    const c = await api<Conta | null>("/api/conta").catch(() => null);
    set({ ...(c ?? vazio), carregado: true });
  },
  entrar: async (modo, email, senha) => {
    const c = await api<Conta & { plano: string }>("/api/conta/entrar", "POST", { modo, email, senha });
    set({ ...c, carregado: true });
    return c;
  },
  sair: async () => {
    await api("/api/conta", "DELETE").catch(() => {});
    set({ ...vazio, carregado: true });
  },
  atualizar: async (p) => set(await api<Conta>("/api/conta", "PATCH", p)),
  trocarSenha: async (atual, nova) => set(await api<Conta>("/api/conta/senha", "POST", { atual, nova })),
}));

"use client";

import { create } from "zustand";
import { api } from "./api";

/** Sessão do dono da loja. A sessão é um cookie que o servidor guarda; aqui ficam só os dados da conta. */
type Conta = { email: string; nome: string; telefone: string; senhaTrocadaEm?: number; whatsapp: string; whatsappOk: boolean; admin: boolean; teste?: boolean };

type Sessao = {
  email: string | null;
  nome: string;
  telefone: string;
  senhaTrocadaEm?: number;
  whatsapp: string;
  /** o painel só abre com o WhatsApp confirmado por código */
  whatsappOk: boolean;
  admin: boolean;
  /** conta de teste: o painel não grava nada */
  teste: boolean;
  /** já perguntou ao servidor quem está logado */
  carregado: boolean;
  carregar: () => Promise<void>;
  entrar: (modo: "entrar" | "criar" | "teste", email?: string, senha?: string, whatsapp?: string) => Promise<{ plano: string; envio: string | null }>;
  /** Manda (de novo) o código; com `whatsapp`, troca o número antes. */
  pedirCodigo: (whatsapp?: string) => Promise<void>;
  confirmarCodigo: (codigo: string) => Promise<void>;
  sair: () => Promise<void>;
  atualizar: (p: Partial<Pick<Conta, "email" | "nome" | "telefone">>) => Promise<void>;
  trocarSenha: (atual: string, nova: string) => Promise<void>;
};

const vazio = { email: null, nome: "", telefone: "", senhaTrocadaEm: undefined, whatsapp: "", whatsappOk: false, admin: false, teste: false };

export const useSessao = create<Sessao>()((set) => ({
  ...vazio,
  carregado: false,
  carregar: async () => {
    const c = await api<Conta | null>("/api/conta").catch(() => null);
    set({ ...(c ?? vazio), carregado: true });
  },
  entrar: async (modo, email, senha, whatsapp) => {
    const c = await api<Conta & { plano: string; envio: string | null }>("/api/conta/entrar", "POST", { modo, email, senha, whatsapp });
    set({ ...c, carregado: true });
    return c;
  },
  pedirCodigo: async (whatsapp) => set(await api<Conta>("/api/conta/whatsapp", "POST", whatsapp === undefined ? {} : { whatsapp })),
  confirmarCodigo: async (codigo) => set(await api<Conta>("/api/conta/whatsapp/confirmar", "POST", { codigo })),
  sair: async () => {
    await api("/api/conta", "DELETE").catch(() => {});
    set({ ...vazio, carregado: true });
  },
  atualizar: async (p) => set(await api<Conta>("/api/conta", "PATCH", p)),
  trocarSenha: async (atual, nova) => set(await api<Conta>("/api/conta/senha", "POST", { atual, nova })),
}));

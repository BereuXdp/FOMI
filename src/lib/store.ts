"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CATEGORIAS_DEMO, ENTREGADORES_DEMO, INTEGRACOES_INICIAIS, LOJA_DEMO, PRODUTOS_DEMO } from "./demo";
import type { Ciclo, Plano } from "./planos";
import { CORES_PESSOA, codigoGrupo, novoId, somaItens } from "./formato";
import type {
  Categoria, Entregador, GrupoPedido, Integracoes, ItemCarrinho, LogIntegracao, Loja, Pagamento, Participante, Pedido, Ponto, Produto, StatusPedido, TipoEntrega,
} from "./tipos";

/**
 * Protótipo: tudo fica no localStorage do navegador.
 * Abas diferentes do mesmo navegador se sincronizam (evento "storage"),
 * então dá para testar painel + cardápio + pedido em grupo lado a lado.
 * No produto real isso vira banco de dados + tempo real (ex.: Supabase / websockets).
 */

const CHAVE = "cardapio-digital-v1";

export type DadosCheckout = {
  cliente: string;
  telefone: string;
  tipo: TipoEntrega;
  mesa?: number;
  endereco?: string;
  pagamento: Pagamento;
  trocoPara?: number;
};

type Estado = {
  loja: Loja;
  categorias: Categoria[];
  produtos: Produto[];
  pedidos: Pedido[];
  grupos: Record<string, GrupoPedido>;
  carrinho: ItemCarrinho[];
  ultimoNumero: number;
  cliente: { nome: string; telefone: string; endereco: string };
  entregadores: Entregador[];
  integracoes: Integracoes;
  logIntegracoes: LogIntegracao[];
  assinatura: Assinatura;

  // carrinho
  adicionar: (item: ItemCarrinho) => void;
  mudarQtd: (uid: string, qtd: number) => void;
  limparCarrinho: () => void;

  // grupo
  criarGrupo: (eu: Participante) => string;
  entrarGrupo: (codigo: string, eu: Participante) => boolean;
  adicionarNoGrupo: (codigo: string, item: ItemCarrinho) => void;
  mudarQtdGrupo: (codigo: string, uid: string, qtd: number) => void;
  marcarPronto: (codigo: string, pessoaId: string, pronto: boolean) => void;
  /** Quem não criou sai do grupo e leva os itens dele de volta para a própria sacola. */
  sairGrupo: (codigo: string, pessoaId: string) => void;
  /** Quem criou cancela o grupo para todos; os itens dele voltam para a sacola. */
  cancelarGrupo: (codigo: string) => void;

  // pedidos
  fazerPedido: (d: DadosCheckout, itens: ItemCarrinho[], grupo?: Pedido["grupo"], codigoGrupo?: string) => Pedido;
  mudarStatus: (id: string, status: StatusPedido) => void;

  // painel
  salvarLoja: (l: Partial<Loja>) => void;
  salvarProduto: (p: Produto) => void;
  removerProduto: (id: string) => void;
  importar: (categorias: Categoria[], produtos: Produto[], modo: "somar" | "substituir") => void;
  salvarCategoria: (c: Categoria) => void;
  removerCategoria: (id: string) => void;
  restaurarDemo: () => void;

  // entregas
  definirDestino: (pedidoId: string, p: Ponto) => void;
  atribuirEntregador: (pedidoId: string, entregadorId: string) => void;
  salvarEntregador: (e: Entregador) => void;
  removerEntregador: (id: string) => void;
  moverEntregador: (id: string, p: Ponto, origem: "gps" | "simulado") => void;

  // integrações
  salvarIntegracoes: <K extends keyof Integracoes>(k: K, v: Partial<Integracoes[K]>) => void;
  registrar: (origem: string, texto: string, ok?: boolean) => void;

  // plano
  mudarAssinatura: (a: Partial<Assinatura>) => void;
};

export type Assinatura = { plano: Plano; ciclo: Ciclo; desde?: number };
const assinaturaInicial = (): Assinatura => ({ plano: "gratis", ciclo: "anual" });

const inicial = () => ({
  loja: LOJA_DEMO,
  categorias: CATEGORIAS_DEMO,
  produtos: PRODUTOS_DEMO,
  pedidos: [] as Pedido[],
  grupos: {} as Record<string, GrupoPedido>,
  carrinho: [] as ItemCarrinho[],
  ultimoNumero: 100,
  cliente: { nome: "", telefone: "", endereco: "" },
  entregadores: ENTREGADORES_DEMO,
  integracoes: INTEGRACOES_INICIAIS,
  logIntegracoes: [] as LogIntegracao[],
  assinatura: assinaturaInicial(),
});

export const useLoja = create<Estado>()(
  persist(
    (set, get) => ({
      ...inicial(),

      adicionar: (item) => set((s) => ({ carrinho: [...s.carrinho, item] })),
      mudarQtd: (uid, qtd) =>
        set((s) => ({
          carrinho: qtd <= 0 ? s.carrinho.filter((i) => i.uid !== uid) : s.carrinho.map((i) => (i.uid === uid ? { ...i, qtd } : i)),
        })),
      limparCarrinho: () => set({ carrinho: [] }),

      criarGrupo: (eu) => {
        const codigo = codigoGrupo();
        set((s) => ({
          grupos: {
            ...s.grupos,
            [codigo]: {
              codigo, donoId: eu.id, participantes: [eu], prontos: [], status: "aberto", criadoEm: Date.now(),
              // o que já estava na sacola entra no grupo como meu
              itens: s.carrinho.map((i) => ({ ...i, participanteId: eu.id })),
            },
          },
          carrinho: [],
        }));
        return codigo;
      },
      entrarGrupo: (codigo, eu) => {
        const g = get().grupos[codigo];
        if (!g || g.status !== "aberto") return false;
        if (!g.participantes.some((p) => p.id === eu.id)) {
          const cor = CORES_PESSOA[g.participantes.length % CORES_PESSOA.length];
          set((s) => ({
            grupos: { ...s.grupos, [codigo]: { ...g, participantes: [...g.participantes, { ...eu, cor }] } },
          }));
        }
        return true;
      },
      adicionarNoGrupo: (codigo, item) =>
        set((s) => {
          const g = s.grupos[codigo];
          if (!g) return s;
          return {
            grupos: {
              ...s.grupos,
              [codigo]: { ...g, itens: [...g.itens, item], prontos: g.prontos.filter((p) => p !== item.participanteId) },
            },
          };
        }),
      mudarQtdGrupo: (codigo, uid, qtd) =>
        set((s) => {
          const g = s.grupos[codigo];
          if (!g) return s;
          const itens = qtd <= 0 ? g.itens.filter((i) => i.uid !== uid) : g.itens.map((i) => (i.uid === uid ? { ...i, qtd } : i));
          return { grupos: { ...s.grupos, [codigo]: { ...g, itens } } };
        }),
      marcarPronto: (codigo, pessoaId, pronto) =>
        set((s) => {
          const g = s.grupos[codigo];
          if (!g) return s;
          const prontos = pronto ? [...new Set([...g.prontos, pessoaId])] : g.prontos.filter((p) => p !== pessoaId);
          return { grupos: { ...s.grupos, [codigo]: { ...g, prontos } } };
        }),

      sairGrupo: (codigo, pessoaId) =>
        set((s) => {
          const g = s.grupos[codigo];
          if (!g) return s;
          return {
            grupos: {
              ...s.grupos,
              [codigo]: {
                ...g,
                participantes: g.participantes.filter((p) => p.id !== pessoaId),
                itens: g.itens.filter((i) => i.participanteId !== pessoaId),
                prontos: g.prontos.filter((p) => p !== pessoaId),
              },
            },
            carrinho: [...s.carrinho, ...g.itens.filter((i) => i.participanteId === pessoaId).map((i) => ({ ...i, participanteId: undefined }))],
          };
        }),
      cancelarGrupo: (codigo) =>
        set((s) => {
          const g = s.grupos[codigo];
          if (!g) return s;
          return {
            grupos: { ...s.grupos, [codigo]: { ...g, status: "cancelado" } },
            carrinho: [...s.carrinho, ...g.itens.filter((i) => i.participanteId === g.donoId).map((i) => ({ ...i, participanteId: undefined }))],
          };
        }),

      fazerPedido: (d, itens, grupo, codigo) => {
        const s = get();
        const subtotal = somaItens(itens);
        const taxa = d.tipo === "entrega" ? s.loja.taxaEntrega : 0;
        const agora = Date.now();
        const pedido: Pedido = {
          id: novoId(),
          numero: s.ultimoNumero + 1,
          criadoEm: agora,
          ...d,
          itens,
          subtotal,
          taxa,
          total: subtotal + taxa,
          status: "novo",
          historico: [{ status: "novo", em: agora }],
          grupo,
        };
        set((st) => ({
          pedidos: [pedido, ...st.pedidos],
          ultimoNumero: pedido.numero,
          carrinho: codigo ? st.carrinho : [],
          cliente: { nome: d.cliente, telefone: d.telefone, endereco: d.endereco ?? st.cliente.endereco },
          grupos: codigo && st.grupos[codigo]
            ? { ...st.grupos, [codigo]: { ...st.grupos[codigo], status: "enviado", pedidoId: pedido.id } }
            : st.grupos,
        }));
        return pedido;
      },
      mudarStatus: (id, status) =>
        set((s) => ({
          pedidos: s.pedidos.map((p) =>
            p.id === id ? { ...p, status, historico: [...p.historico, { status, em: Date.now() }] } : p,
          ),
        })),

      salvarLoja: (l) => set((s) => ({ loja: { ...s.loja, ...l } })),
      salvarProduto: (p) =>
        set((s) => ({
          produtos: s.produtos.some((x) => x.id === p.id) ? s.produtos.map((x) => (x.id === p.id ? p : x)) : [...s.produtos, p],
        })),
      removerProduto: (id) => set((s) => ({ produtos: s.produtos.filter((p) => p.id !== id) })),
      importar: (cats, prods, modo) =>
        set((s) => {
          if (modo === "substituir") return { categorias: cats, produtos: prods };
          // somar: categoria com mesmo nome é reaproveitada
          const categorias = [...s.categorias];
          const mapa = new Map<string, string>();
          for (const c of cats) {
            const igual = categorias.find((x) => x.nome.toLowerCase() === c.nome.toLowerCase());
            if (igual) mapa.set(c.id, igual.id);
            else { categorias.push(c); mapa.set(c.id, c.id); }
          }
          return { categorias, produtos: [...s.produtos, ...prods.map((p) => ({ ...p, categoriaId: mapa.get(p.categoriaId) ?? p.categoriaId }))] };
        }),
      salvarCategoria: (c) =>
        set((s) => ({
          categorias: s.categorias.some((x) => x.id === c.id) ? s.categorias.map((x) => (x.id === c.id ? c : x)) : [...s.categorias, c],
        })),
      removerCategoria: (id) =>
        set((s) => ({ categorias: s.categorias.filter((c) => c.id !== id), produtos: s.produtos.filter((p) => p.categoriaId !== id) })),
      restaurarDemo: () => set(inicial()),

      definirDestino: (id, p) => set((s) => ({ pedidos: s.pedidos.map((x) => (x.id === id ? { ...x, destino: p } : x)) })),
      atribuirEntregador: (id, eid) =>
        set((s) => {
          const loja = s.loja.local;
          return {
            pedidos: s.pedidos.map((x) =>
              x.id === id ? { ...x, entregadorId: eid, status: "a_caminho" as const, historico: [...x.historico, { status: "a_caminho" as const, em: Date.now() }] } : x,
            ),
            // o entregador começa na loja
            entregadores: s.entregadores.map((e) => (e.id === eid ? { ...e, posicao: { ...loja, em: Date.now(), origem: e.posicao?.origem ?? "simulado" } } : e)),
          };
        }),
      salvarEntregador: (e) =>
        set((s) => ({ entregadores: s.entregadores.some((x) => x.id === e.id) ? s.entregadores.map((x) => (x.id === e.id ? e : x)) : [...s.entregadores, e] })),
      removerEntregador: (id) => set((s) => ({ entregadores: s.entregadores.filter((e) => e.id !== id) })),
      moverEntregador: (id, p, origem) =>
        set((s) => ({ entregadores: s.entregadores.map((e) => (e.id === id ? { ...e, posicao: { ...p, em: Date.now(), origem } } : e)) })),

      salvarIntegracoes: (k, v) => set((s) => ({ integracoes: { ...s.integracoes, [k]: { ...s.integracoes[k], ...v } } })),
      mudarAssinatura: (a) => set((s) => ({ assinatura: { ...s.assinatura, ...a } })),
      registrar: (origem, texto, ok = true) =>
        set((s) => ({ logIntegracoes: [{ id: novoId(), em: Date.now(), origem, texto, ok }, ...s.logIntegracoes].slice(0, 60) })),
    }),
    {
      name: CHAVE,
      // dados salvos de versões antigas ganham os campos novos
      merge: (salvo, atual) => {
        const s = (salvo ?? {}) as Partial<Estado>;
        return {
          ...atual, ...s,
          entregadores: s.entregadores ?? ENTREGADORES_DEMO,
          integracoes: { ...INTEGRACOES_INICIAIS, ...s.integracoes, ifood: { ...INTEGRACOES_INICIAIS.ifood, ...s.integracoes?.ifood }, webhook: { ...INTEGRACOES_INICIAIS.webhook, ...s.integracoes?.webhook } },
          logIntegracoes: s.logIntegracoes ?? [],
          // o teste grátis do Pro saiu: quem estava testando volta para o Grátis
          assinatura: s.assinatura ? { plano: s.assinatura.plano, ciclo: s.assinatura.ciclo, desde: s.assinatura.desde } : assinaturaInicial(),
          loja: { ...LOJA_DEMO, ...s.loja, tema: { ...LOJA_DEMO.tema, ...s.loja?.tema }, recursos: { ...LOJA_DEMO.recursos, ...s.loja?.recursos } } };
      },
    },
  ),
);

// Sincroniza abas do mesmo navegador
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === CHAVE) useLoja.persist.rehydrate();
  });
}

/** Evita diferença entre o HTML do servidor e o estado salvo no navegador. */
export function useMontado() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** Quem sou eu nesta aba (para o pedido em grupo). Cada aba = uma pessoa. */
export function useEu() {
  const [eu, setEu] = useState<Participante | null>(null);
  const [carregado, setCarregado] = useState(false);
  useEffect(() => {
    const salvo = sessionStorage.getItem("eu");
    if (salvo) setEu(JSON.parse(salvo));
    setCarregado(true);
  }, []);
  const definir = (nome: string) => {
    const p: Participante = { id: eu?.id ?? novoId(), nome, cor: eu?.cor ?? CORES_PESSOA[0] };
    sessionStorage.setItem("eu", JSON.stringify(p));
    setEu(p);
    return p;
  };
  return { eu, definir, carregado };
}

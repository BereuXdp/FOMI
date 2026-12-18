"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "./api";
import { CATEGORIAS_DEMO, INTEGRACOES_INICIAIS, LOJA_DEMO, PRODUTOS_DEMO } from "./demo";
import { CORES_PESSOA, codigoGrupo, novoId, acharPratoIgual, chaveNome } from "./formato";
import { aplicarNoGrupo, type AcaoGrupo } from "./grupo";
import type {
  Assinatura, Categoria, Entregador, Etiqueta, GrupoPedido, Integracoes, ItemCarrinho, LogIntegracao, Loja, Pagamento, Participante, Pedido, Ponto, Produto, StatusPedido, TipoEntrega,
} from "./tipos";

/**
 * Estado das telas. Os dados moram no banco (rotas em /api):
 * - painel: ligarPainel() carrega a loja do dono, salva cada mudança e busca pedidos novos a cada poucos segundos;
 * - cardápio: abrirLoja() carrega o cardápio público; o pedido em grupo é buscado de novo enquanto está aberto.
 * No navegador ficam só a sacola e os dados do cliente.
 */

const CHAVE = "cardapio-digital-v2";

export type DadosCheckout = {
  cliente: string;
  telefone: string;
  tipo: TipoEntrega;
  mesa?: number;
  endereco?: string;
  pagamento: Pagamento;
  trocoPara?: number;
};

export type { Assinatura };

type Estado = {
  loja: Loja;
  categorias: Categoria[];
  produtos: Produto[];
  pedidos: Pedido[];
  grupos: Record<string, GrupoPedido>;
  carrinho: ItemCarrinho[];
  cliente: { nome: string; telefone: string; endereco: string };
  entregadores: Entregador[];
  integracoes: Integracoes;
  logIntegracoes: LogIntegracao[];
  assinatura: Assinatura;
  /** mensagem quando uma mudança do painel não chegou ao servidor */
  semSalvar: string | null;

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
  fazerPedido: (d: DadosCheckout, itens: ItemCarrinho[], grupo?: Pedido["grupo"], codigoGrupo?: string) => Promise<Pedido>;
  mudarStatus: (id: string, status: StatusPedido) => void;

  // painel
  salvarLoja: (l: Partial<Loja>) => void;
  salvarProduto: (p: Produto) => void;
  removerProduto: (id: string) => void;
  importar: (categorias: Categoria[], produtos: Produto[], modo: "somar" | "substituir" | "atualizar") => void;
  salvarCategoria: (c: Categoria) => void;
  removerCategoria: (id: string) => void;
  /** Leva o prato para a categoria (e para antes de outro prato, se disser qual). */
  moverProduto: (id: string, categoriaId: string, antesDe?: string) => void;
  /** Sobe (-1) ou desce (+1) a categoria no cardápio. */
  moverCategoria: (id: string, passo: -1 | 1) => void;
  /** Põe a categoria antes de outra (sem `antesDe`: no fim). */
  moverCategoriaPara: (id: string, antesDe?: string) => void;
  salvarEtiqueta: (e: Etiqueta) => void;
  /** Apaga a etiqueta da loja e tira ela de todos os pratos. */
  removerEtiqueta: (id: string) => void;
  restaurarDemo: () => Promise<void>;

  // entregas
  definirDestino: (pedidoId: string, p: Ponto) => void;
  atribuirEntregador: (pedidoId: string, entregadorId: string) => void;
  salvarEntregador: (e: Entregador) => void;
  removerEntregador: (id: string) => void;
  moverEntregador: (id: string, p: Ponto, origem: "gps" | "simulado") => void;

  // integrações
  salvarIntegracoes: <K extends keyof Integracoes>(k: K, v: Partial<Integracoes[K]>) => void;
  registrar: (origem: string, texto: string, ok?: boolean) => void;
};

const inicial = () => ({
  loja: LOJA_DEMO,
  categorias: CATEGORIAS_DEMO,
  produtos: PRODUTOS_DEMO,
  pedidos: [] as Pedido[],
  grupos: {} as Record<string, GrupoPedido>,
  carrinho: [] as ItemCarrinho[],
  cliente: { nome: "", telefone: "", endereco: "" },
  entregadores: [] as Entregador[],
  integracoes: INTEGRACOES_INICIAIS,
  logIntegracoes: [] as LogIntegracao[],
  assinatura: { plano: "gratis", ciclo: "anual" } as Assinatura,
  semSalvar: null as string | null,
});

/** Falha de gravação do painel: aparece no topo do painel. */
const avisar = (e: unknown) => useLoja.setState({ semSalvar: e instanceof Error ? e.message : "Não consegui salvar." });

/** Manda uma ação do grupo para o servidor e fica com a versão dele (a mais nova). */
const noServidor = (codigo: string, a: AcaoGrupo) =>
  api<GrupoPedido>(`/api/grupos/${codigo}`, "POST", a)
    .then((g) => useLoja.setState((s) => ({ grupos: { ...s.grupos, [codigo]: g } })))
    .catch(() => {});

const mudarPedido = (id: string, corpo: object) => api(`/api/pedidos/${id}`, "PATCH", corpo).catch(avisar);

export const useLoja = create<Estado>()(
  persist(
    (set, get) => {
      /** Aplica a ação no grupo daqui na hora e manda para o servidor. */
      const noGrupo = (codigo: string, a: AcaoGrupo) => {
        const g = get().grupos[codigo];
        if (!g) return;
        set((s) => ({ grupos: { ...s.grupos, [codigo]: aplicarNoGrupo(g, a) } }));
        noServidor(codigo, a);
      };

      return {
        ...inicial(),

        adicionar: (item) => set((s) => ({ carrinho: [...s.carrinho, item] })),
        mudarQtd: (uid, qtd) =>
          set((s) => ({
            carrinho: qtd <= 0 ? s.carrinho.filter((i) => i.uid !== uid) : s.carrinho.map((i) => (i.uid === uid ? { ...i, qtd } : i)),
          })),
        limparCarrinho: () => set({ carrinho: [] }),

        criarGrupo: (eu) => {
          const codigo = codigoGrupo();
          const grupo: GrupoPedido = {
            codigo, donoId: eu.id, participantes: [{ ...eu, cor: CORES_PESSOA[0] }], prontos: [], status: "aberto", criadoEm: Date.now(),
            // o que já estava na sacola entra no grupo como meu
            itens: get().carrinho.map((i) => ({ ...i, participanteId: eu.id })),
          };
          set((s) => ({ grupos: { ...s.grupos, [codigo]: grupo }, carrinho: [] }));
          api(`/api/grupos/${codigo}`, "PUT", { slug: get().loja.slug, grupo }).catch(() =>
            // não criou no servidor: os itens voltam para a sacola
            set((s) => ({ grupos: { ...s.grupos, [codigo]: { ...grupo, status: "cancelado" } }, carrinho: [...s.carrinho, ...grupo.itens.map((i) => ({ ...i, participanteId: undefined }))] })),
          );
          return codigo;
        },
        entrarGrupo: (codigo, eu) => {
          const g = get().grupos[codigo];
          if (!g || g.status !== "aberto") return false;
          if (!g.participantes.some((p) => p.id === eu.id)) noGrupo(codigo, { tipo: "entrar", eu });
          return true;
        },
        adicionarNoGrupo: (codigo, item) => noGrupo(codigo, { tipo: "adicionar", item }),
        mudarQtdGrupo: (codigo, uid, qtd) => noGrupo(codigo, { tipo: "qtd", uid, qtd }),
        marcarPronto: (codigo, pessoaId, pronto) => noGrupo(codigo, { tipo: "pronto", pessoaId, pronto }),
        sairGrupo: (codigo, pessoaId) => {
          const g = get().grupos[codigo];
          if (!g) return;
          set((s) => ({ carrinho: [...s.carrinho, ...g.itens.filter((i) => i.participanteId === pessoaId).map((i) => ({ ...i, participanteId: undefined }))] }));
          noGrupo(codigo, { tipo: "sair", pessoaId });
        },
        cancelarGrupo: (codigo) => {
          const g = get().grupos[codigo];
          if (!g) return;
          set((s) => ({ carrinho: [...s.carrinho, ...g.itens.filter((i) => i.participanteId === g.donoId).map((i) => ({ ...i, participanteId: undefined }))] }));
          noGrupo(codigo, { tipo: "cancelar", pessoaId: g.donoId });
        },

        fazerPedido: async (d, itens, grupo, codigo) => {
          // o servidor refaz os preços e dá o número do pedido
          const pedido = await api<Pedido>(`/api/lojas/${get().loja.slug}/pedidos`, "POST", { ...d, itens, divisao: grupo?.divisao, codigo });
          set((st) => ({
            carrinho: codigo ? st.carrinho : [],
            cliente: { nome: d.cliente, telefone: d.telefone, endereco: d.endereco ?? st.cliente.endereco },
            grupos: codigo && st.grupos[codigo]
              ? { ...st.grupos, [codigo]: { ...st.grupos[codigo], status: "enviado", pedidoId: pedido.id } }
              : st.grupos,
          }));
          return pedido;
        },
        mudarStatus: (id, status) => {
          set((s) => ({
            pedidos: s.pedidos.map((p) =>
              p.id === id ? { ...p, status, historico: [...p.historico, { status, em: Date.now() }] } : p,
            ),
          }));
          mudarPedido(id, { status });
        },

        salvarLoja: (l) => set((s) => ({ loja: { ...s.loja, ...l } })),
        salvarProduto: (p) =>
          set((s) => ({
            produtos: s.produtos.some((x) => x.id === p.id) ? s.produtos.map((x) => (x.id === p.id ? p : x)) : [...s.produtos, p],
          })),
        removerProduto: (id) => set((s) => ({ produtos: s.produtos.filter((p) => p.id !== id) })),
        importar: (cats, prods, modo) =>
          set((s) => {
            if (modo === "substituir") return { categorias: cats, produtos: prods };
            // somar e atualizar: categoria com mesmo nome é reaproveitada
            const categorias = [...s.categorias];
            const mapa = new Map<string, string>();
            for (const c of cats) {
              const igual = categorias.find((x) => chaveNome(x.nome) === chaveNome(c.nome));
              if (igual) mapa.set(c.id, igual.id);
              else { categorias.push(c); mapa.set(c.id, c.id); }
            }
            const novos = prods.map((p) => ({ ...p, categoriaId: mapa.get(p.categoriaId) ?? p.categoriaId }));
            if (modo === "somar") return { categorias, produtos: [...s.produtos, ...novos] };
            // atualizar: prato que já existe (mesmo código ou nome) só troca o preço e ganha o que faltava; o resto entra como novo
            const produtos = [...s.produtos];
            for (const p of novos) {
              const i = acharPratoIgual(produtos, p);
              if (i < 0) { produtos.push(p); continue; }
              const a = produtos[i];
              produtos[i] = {
                ...a,
                preco: p.preco || a.preco,
                descricao: a.descricao || p.descricao,
                foto: a.foto || p.foto,
                codigo: a.codigo || p.codigo,
                complementos: a.complementos.length ? a.complementos : p.complementos,
              };
            }
            // categoria nova que ficou sem prato (todos já existiam) não entra
            return { categorias: categorias.filter((c) => produtos.some((p) => p.categoriaId === c.id || p.outrasCategorias?.includes(c.id))), produtos };
          }),
        salvarCategoria: (c) =>
          set((s) => ({
            categorias: s.categorias.some((x) => x.id === c.id) ? s.categorias.map((x) => (x.id === c.id ? c : x)) : [...s.categorias, c],
          })),
        // prato que também está em outra categoria muda para ela em vez de ser apagado
        removerCategoria: (id) =>
          set((s) => ({
            categorias: s.categorias.filter((c) => c.id !== id),
            produtos: s.produtos.flatMap((p) => {
              const outras = (p.outrasCategorias ?? []).filter((c) => c !== id);
              if (p.categoriaId !== id) return [p.outrasCategorias ? { ...p, outrasCategorias: outras } : p];
              return outras.length ? [{ ...p, categoriaId: outras[0], outrasCategorias: outras.slice(1) }] : [];
            }),
          })),
        moverProduto: (id, categoriaId, antesDe) =>
          set((s) => {
            const p = s.produtos.find((x) => x.id === id);
            if (!p || id === antesDe) return s;
            const resto = s.produtos.filter((x) => x.id !== id);
            const movido = { ...p, categoriaId, ...(p.outrasCategorias && { outrasCategorias: p.outrasCategorias.filter((c) => c !== categoriaId) }) };
            let i = antesDe ? resto.findIndex((x) => x.id === antesDe) : -1;
            // sem "antes de": vai para o fim da categoria
            if (i < 0) i = resto.reduce((ult, x, j) => (x.categoriaId === categoriaId ? j + 1 : ult), resto.length);
            return { produtos: [...resto.slice(0, i), movido, ...resto.slice(i)] };
          }),
        moverCategoria: (id, passo) =>
          set((s) => {
            const i = s.categorias.findIndex((c) => c.id === id);
            const j = i + passo;
            if (i < 0 || j < 0 || j >= s.categorias.length) return s;
            const categorias = [...s.categorias];
            [categorias[i], categorias[j]] = [categorias[j], categorias[i]];
            return { categorias };
          }),
        moverCategoriaPara: (id, antesDe) =>
          set((s) => {
            const c = s.categorias.find((x) => x.id === id);
            if (!c || id === antesDe) return s;
            const resto = s.categorias.filter((x) => x.id !== id);
            const i = antesDe ? resto.findIndex((x) => x.id === antesDe) : -1;
            return { categorias: i < 0 ? [...resto, c] : [...resto.slice(0, i), c, ...resto.slice(i)] };
          }),
        salvarEtiqueta: (e) =>
          set((s) => {
            const lista = s.loja.etiquetas ?? [];
            return { loja: { ...s.loja, etiquetas: lista.some((x) => x.id === e.id) ? lista.map((x) => (x.id === e.id ? e : x)) : [...lista, e] } };
          }),
        removerEtiqueta: (id) =>
          set((s) => ({
            loja: { ...s.loja, etiquetas: (s.loja.etiquetas ?? []).filter((x) => x.id !== id) },
            produtos: s.produtos.map((p) => (p.tags.includes(id) ? { ...p, tags: p.tags.filter((t) => t !== id) } : p)),
          })),
        restaurarDemo: async () => {
          await api("/api/painel/restaurar", "POST").catch(avisar);
          await carregarPainel();
        },

        definirDestino: (id, p) => {
          set((s) => ({ pedidos: s.pedidos.map((x) => (x.id === id ? { ...x, destino: p } : x)) }));
          mudarPedido(id, { destino: p });
        },
        atribuirEntregador: (id, eid) => {
          set((s) => ({
            pedidos: s.pedidos.map((x) =>
              x.id === id ? { ...x, entregadorId: eid, status: "a_caminho" as const, historico: [...x.historico, { status: "a_caminho" as const, em: Date.now() }] } : x,
            ),
          }));
          mudarPedido(id, { entregadorId: eid });
          // o entregador começa na loja
          const e = get().entregadores.find((x) => x.id === eid);
          get().moverEntregador(eid, get().loja.local, e?.posicao?.origem ?? "simulado");
        },
        salvarEntregador: (e) =>
          set((s) => ({ entregadores: s.entregadores.some((x) => x.id === e.id) ? s.entregadores.map((x) => (x.id === e.id ? e : x)) : [...s.entregadores, e] })),
        removerEntregador: (id) => set((s) => ({ entregadores: s.entregadores.filter((e) => e.id !== id) })),
        moverEntregador: (id, p, origem) => {
          set((s) => ({ entregadores: s.entregadores.map((e) => (e.id === id ? { ...e, posicao: { ...p, em: Date.now(), origem } } : e)) }));
          api(`/api/entregadores/${id}`, "POST", { lat: p.lat, lng: p.lng, origem }).catch(() => {});
        },

        salvarIntegracoes: (k, v) => set((s) => ({ integracoes: { ...s.integracoes, [k]: { ...s.integracoes[k], ...v } } })),
        registrar: (origem, texto, ok = true) => {
          set((s) => ({ logIntegracoes: [{ id: novoId(), em: Date.now(), origem, texto, ok }, ...s.logIntegracoes].slice(0, 60) }));
          api("/api/painel/log", "POST", { origem, texto, ok }).catch(() => {});
        },
      };
    },
    {
      name: CHAVE,
      // no navegador só a sacola e os dados de quem pede; o resto vem do servidor
      partialize: (s) => ({ carrinho: s.carrinho, cliente: s.cliente }),
    },
  ),
);

// Sincroniza a sacola entre abas do mesmo navegador
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === CHAVE) useLoja.persist.rehydrate();
  });
}

// ------------------------------------------------------------------ painel <-> servidor

type DocPainel = Pick<Estado, "loja" | "categorias" | "produtos" | "entregadores" | "integracoes" | "assinatura">;
type Vivo = { pedidos: Pedido[]; posicoes: Record<string, Entregador["posicao"]>; logIntegracoes: LogIntegracao[] };

/** true enquanto o estado está sendo trocado pelo que veio do servidor (isso não volta para o servidor). */
let doServidor = false;
const doServidorSet = (parte: Partial<Estado>) => {
  doServidor = true;
  useLoja.setState(parte);
  doServidor = false;
};

/** Conta de teste: dá para mexer em tudo, mas nada vai para o servidor (recarregou, voltou ao exemplo). */
let soTeste = false;
export const modoTeste = () => soTeste;

export async function carregarPainel() {
  const { teste, ...d } = await api<DocPainel & Pick<Vivo, "pedidos" | "logIntegracoes"> & { teste?: boolean }>("/api/painel");
  soTeste = !!teste;
  doServidorSet({ ...d, semSalvar: null });
}

/** O que o painel guarda: a posição do entregador fica de fora (o GPS dele grava separado). */
const docDe = (s: Estado): DocPainel => ({
  loja: s.loja, categorias: s.categorias, produtos: s.produtos, integracoes: s.integracoes, assinatura: s.assinatura,
  entregadores: s.entregadores.map(({ posicao: _, ...e }) => e),
});
const mudouDoc = (a: Estado, b: Estado) =>
  a.loja !== b.loja || a.categorias !== b.categorias || a.produtos !== b.produtos || a.integracoes !== b.integracoes || a.assinatura !== b.assinatura ||
  JSON.stringify(docDe(a).entregadores) !== JSON.stringify(docDe(b).entregadores);

/**
 * Liga o painel ao servidor: carrega, salva as mudanças (com um pequeno atraso para juntar várias)
 * e busca pedidos, GPS e registros a cada 4 segundos. Devolve a função que desliga.
 */
/** Grava agora a mudança que estava esperando (antes de trocar de cardápio). */
export let salvarJa: () => Promise<unknown> = async () => {};

export function ligarPainel(pronto: () => void, falhou: (e: Error) => void) {
  let ativo = true;
  let espera: ReturnType<typeof setTimeout> | undefined;
  let carregado = false;

  // fechando a página: keepalive deixa a gravação terminar (o navegador só aceita até 64 KB)
  const salvar = async (fechando = false) => {
    if (soTeste) return;
    const doc = docDe(useLoja.getState());
    return api("/api/painel", "PUT", doc, { keepalive: fechando && JSON.stringify(doc).length < 60_000 })
      .then(() => useLoja.getState().semSalvar && useLoja.setState({ semSalvar: null }))
      .catch(avisar);
  };

  const parar = useLoja.subscribe((s, antes) => {
    if (!carregado || doServidor || !mudouDoc(s, antes)) return;
    clearTimeout(espera);
    espera = setTimeout(() => { espera = undefined; salvar(); }, 500);
  });
  // fechou ou recarregou a página com mudança esperando: manda já
  salvarJa = async () => { if (espera) { clearTimeout(espera); espera = undefined; await salvar(); } };
  const aoSair = () => { if (espera) { clearTimeout(espera); espera = undefined; salvar(true); } };
  window.addEventListener("pagehide", aoSair);
  // loja com fotos passa de 64 KB: aí o navegador pergunta antes de sair com mudança por gravar
  const segurar = (e: BeforeUnloadEvent) => { if (espera) e.preventDefault(); };
  window.addEventListener("beforeunload", segurar);

  const buscar = () =>
    api<Vivo>("/api/painel?so=vivo")
      .then((v) => {
        if (!ativo) return;
        const { entregadores } = useLoja.getState();
        doServidorSet({
          pedidos: v.pedidos,
          logIntegracoes: v.logIntegracoes,
          entregadores: entregadores.map((e) => (v.posicoes[e.id] ? { ...e, posicao: v.posicoes[e.id] } : e)),
        });
      })
      .catch(() => {});

  carregarPainel()
    .then(() => { carregado = true; if (ativo) pronto(); })
    .catch((e) => ativo && falhou(e));
  const t = setInterval(() => carregado && buscar(), 4000);

  return () => {
    ativo = false;
    parar();
    clearInterval(t);
    window.removeEventListener("pagehide", aoSair);
    window.removeEventListener("beforeunload", segurar);
    aoSair();
  };
}

// ------------------------------------------------------------------ cardápio público

/** Carrega o cardápio público da loja. */
export async function abrirLoja(slug: string) {
  const d = await api<Pick<Estado, "loja" | "categorias" | "produtos" | "assinatura">>(`/api/lojas/${encodeURIComponent(slug)}`);
  useLoja.setState(d);
}

/** Enquanto a pessoa está num pedido em grupo, busca o grupo de novo a cada 2 segundos. */
export function useGrupoAoVivo(codigo: string | undefined) {
  useEffect(() => {
    if (!codigo) return;
    let vivo = true;
    const buscar = () =>
      api<GrupoPedido>(`/api/grupos/${codigo}`)
        .then((g) => vivo && useLoja.setState((s) => ({ grupos: { ...s.grupos, [codigo]: g } })))
        .catch(() => {});
    buscar();
    const t = setInterval(buscar, 2000);
    return () => { vivo = false; clearInterval(t); };
  }, [codigo]);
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

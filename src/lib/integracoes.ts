"use client";

import { emojiPara } from "./importar";
import { novoId } from "./formato";
import { useLoja } from "./store";
import { temPro } from "@/components/plano";
import type { Categoria, EventoWebhook, Produto } from "./tipos";

// ------------------------------------------------------------------ iFood

export type AcaoIfood = "testar" | "status" | "fechar" | "abrir" | "cardapio";

export type CardapioIfood = {
  categorias: {
    nome: string;
    itens: {
      id: string; nome: string; descricao: string; preco: number; precoAntigo?: number; foto?: string; disponivel: boolean;
      serve: number; vegano: boolean; grupos: { nome: string; min: number; max: number; opcoes: { nome: string; preco: number }[] }[];
    }[];
  }[];
};

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fala com o iFood pelo servidor (ou simula, no modo demonstração). */
export async function ifood<T = Record<string, unknown>>(acao: AcaoIfood, extra: Record<string, unknown> = {}): Promise<T> {
  const cfg = useLoja.getState().integracoes.ifood;
  if (cfg.demo) return simular(acao) as T;
  const r = await fetch("/api/integracoes/ifood", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ acao, clientId: cfg.clientId, clientSecret: cfg.clientSecret, merchantId: cfg.merchantId, interrupcaoId: cfg.interrupcaoId, ...extra }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erro ?? `Erro ${r.status}`);
  return d as T;
}

async function simular(acao: AcaoIfood) {
  await espera(600);
  const loja = useLoja.getState().loja;
  switch (acao) {
    case "testar": return { ok: true, nome: `${loja.nome} (demonstração)` };
    case "status": return { aberta: loja.aberta, estado: loja.aberta ? "OK" : "CLOSED" };
    case "fechar": return { ok: true, interrupcaoId: `demo-${novoId()}` };
    case "abrir": return { ok: true, removidas: 1 };
    case "cardapio":
      return {
        categorias: [
          { nome: "Pastéis", itens: [
            { id: "d1", nome: "Pastel de carne", descricao: "Carne moída temperada", preco: 12, disponivel: true, serve: 1, vegano: false, grupos: [] },
            { id: "d2", nome: "Pastel de queijo", descricao: "Mussarela derretida", preco: 11, disponivel: true, serve: 1, vegano: false,
              grupos: [{ nome: "Borda", min: 0, max: 1, opcoes: [{ nome: "Catupiry", preco: 3 }, { nome: "Cheddar", preco: 3 }] }] },
          ] },
          { nome: "Bebidas iFood", itens: [
            { id: "d3", nome: "Caldo de cana 500ml", descricao: "", preco: 9, disponivel: true, serve: 1, vegano: true, grupos: [] },
          ] },
        ],
      } satisfies CardapioIfood;
  }
}

/** Converte o cardápio do iFood nos produtos deste sistema. */
export function deIfood(c: CardapioIfood): { categorias: Categoria[]; produtos: Produto[] } {
  const categorias: Categoria[] = [];
  const produtos: Produto[] = [];
  for (const cat of c.categorias) {
    const categoria = { id: novoId(), nome: cat.nome };
    categorias.push(categoria);
    for (const it of cat.itens)
      produtos.push({
        id: novoId(), categoriaId: categoria.id, nome: it.nome, descricao: it.descricao, preco: it.preco, precoAntigo: it.precoAntigo,
        foto: it.foto, emoji: emojiPara(it.nome, cat.nome), serve: it.serve || 1, tags: it.vegano ? ["vegetariano"] : [], disponivel: it.disponivel,
        complementos: it.grupos.map((g) => ({ id: novoId(), nome: g.nome, min: g.min, max: g.max, opcoes: g.opcoes.map((o) => ({ id: novoId(), ...o })) })),
      });
  }
  return { categorias, produtos };
}

// ------------------------------------------------------------------ webhook

/** Avisa outro sistema (PDV, ERP, automação) que algo aconteceu. Não trava a tela se falhar. */
export function emitir(evento: EventoWebhook, dados: unknown) {
  const { integracoes, registrar } = useLoja.getState();
  const w = integracoes.webhook;
  if (!temPro()) return; // webhook é do plano Pro
  if (!w.ativo || !w.url || !w.eventos.includes(evento)) return;
  fetch("/api/integracoes/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: w.url, evento, dados }),
  })
    .then(async (r) => {
      const d = await r.json().catch(() => ({}));
      registrar("Webhook", r.ok ? `${evento} enviado (resposta ${d.status})` : `${evento} falhou: ${d.erro ?? r.status}`, r.ok);
    })
    .catch(() => registrar("Webhook", `${evento} falhou: sem conexão`, false));
}

// ------------------------------------------------------------------ abrir / fechar a loja

/**
 * Abre ou fecha a loja aqui e, se estiver ligado, no iFood também.
 * No iFood, "fechar" cria uma interrupção (pausa) e "abrir" remove essa interrupção.
 */
export async function alternarLoja(aberta: boolean): Promise<{ ok: boolean; texto: string }> {
  const s = useLoja.getState();
  s.salvarLoja({ aberta });
  emitir("loja.status", { aberta });
  const cfg = s.integracoes.ifood;
  if (!cfg.ativo || !cfg.sincronizarStatus || !temPro()) return { ok: true, texto: aberta ? "Loja aberta" : "Loja fechada" };

  try {
    if (aberta) {
      await ifood("abrir");
      s.salvarIntegracoes("ifood", { interrupcaoId: undefined, estado: "OK", ultimaSync: Date.now() });
    } else {
      const r = await ifood<{ interrupcaoId?: string }>("fechar", { horas: 12 });
      s.salvarIntegracoes("ifood", { interrupcaoId: r.interrupcaoId, estado: "CLOSED", ultimaSync: Date.now() });
    }
    const texto = aberta ? "Loja aberta aqui e no iFood" : "Loja fechada aqui e no iFood";
    s.registrar("iFood", texto);
    return { ok: true, texto };
  } catch (e) {
    const texto = `Aqui mudou, mas o iFood não: ${e instanceof Error ? e.message : "erro"}`;
    s.registrar("iFood", texto, false);
    return { ok: false, texto };
  }
}

import { CORES_PESSOA } from "./formato";
import type { GrupoPedido, ItemCarrinho, Participante } from "./tipos";

/** O que cada pessoa pode fazer num pedido em grupo. Roda igual no navegador e no servidor. */
export type AcaoGrupo =
  | { tipo: "entrar"; eu: Participante }
  | { tipo: "adicionar"; item: ItemCarrinho }
  | { tipo: "qtd"; uid: string; qtd: number }
  | { tipo: "pronto"; pessoaId: string; pronto: boolean }
  | { tipo: "sair"; pessoaId: string }
  | { tipo: "cancelar"; pessoaId: string };

export function aplicarNoGrupo(g: GrupoPedido, a: AcaoGrupo): GrupoPedido {
  if (g.status !== "aberto") return g;
  switch (a.tipo) {
    case "entrar":
      if (g.participantes.some((p) => p.id === a.eu.id)) return g;
      return { ...g, participantes: [...g.participantes, { ...a.eu, cor: CORES_PESSOA[g.participantes.length % CORES_PESSOA.length] }] };
    case "adicionar":
      return { ...g, itens: [...g.itens, a.item], prontos: g.prontos.filter((p) => p !== a.item.participanteId) };
    case "qtd":
      return { ...g, itens: a.qtd <= 0 ? g.itens.filter((i) => i.uid !== a.uid) : g.itens.map((i) => (i.uid === a.uid ? { ...i, qtd: a.qtd } : i)) };
    case "pronto":
      return { ...g, prontos: a.pronto ? [...new Set([...g.prontos, a.pessoaId])] : g.prontos.filter((p) => p !== a.pessoaId) };
    case "sair":
      return {
        ...g,
        participantes: g.participantes.filter((p) => p.id !== a.pessoaId),
        itens: g.itens.filter((i) => i.participanteId !== a.pessoaId),
        prontos: g.prontos.filter((p) => p !== a.pessoaId),
      };
    case "cancelar":
      // só quem criou cancela para todos
      return a.pessoaId === g.donoId ? { ...g, status: "cancelado" } : g;
  }
}

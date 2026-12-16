import { novoId } from "./formato";
import type { Categoria, Escolha, ItemCarrinho, Produto } from "./tipos";

export type Preferencias = {
  pessoas: number;
  orcamento: number | null; // null = sem limite
  vegetariano: boolean;
  semLactose: boolean;
  semPicante: boolean;
  bebida: boolean;
  sobremesa: boolean;
};

type Papel = "principal" | "porcao" | "bebida" | "sobremesa";

const papel = (c?: Categoria): Papel => {
  const n = (c?.nome ?? "").toLowerCase();
  if (n.includes("bebida") || n.includes("drink") || n.includes("suco")) return "bebida";
  if (n.includes("sobremesa") || n.includes("doce")) return "sobremesa";
  if (n.includes("porç") || n.includes("porc") || n.includes("entrada") || n.includes("petisco")) return "porcao";
  return "principal";
};

/** Item com as escolhas obrigatórias preenchidas com a primeira opção. */
export function itemPadrao(p: Produto, qtd = 1, participanteId?: string): ItemCarrinho {
  const escolhas: Escolha[] = p.complementos
    .filter((g) => g.min > 0 && g.opcoes.length)
    .map((g) => ({ grupoId: g.id, opcaoId: g.opcoes[0].id, nome: g.opcoes[0].nome, preco: g.opcoes[0].preco, qtd: 1 }));
  const precoUnit = p.preco + escolhas.reduce((s, e) => s + e.preco, 0);
  return { uid: novoId(), produtoId: p.id, nome: p.nome, precoUnit, qtd, escolhas, obs: "", participanteId };
}

/**
 * "Monta pra mim": monta um pedido que alimenta todo mundo, respeita restrições
 * e tenta caber no orçamento. Regra simples e previsível (sem IA paga por trás).
 * `variar` embaralha empates para o botão "Outra sugestão".
 */
export function sugerir(produtos: Produto[], categorias: Categoria[], pref: Preferencias, variar = 0) {
  const catDe = (p: Produto) => categorias.find((c) => c.id === p.categoriaId);
  const ok = produtos.filter(
    (p) =>
      p.disponivel &&
      (!pref.vegetariano || p.tags.includes("vegetariano")) &&
      (!pref.semLactose || p.tags.includes("sem_lactose")) &&
      (!pref.semPicante || !p.tags.includes("picante")),
  );
  const ruido = (p: Produto) => (variar ? ((p.id.length * 7 + variar * 13) % 10) / 100 : 0);
  const porPapel = (r: Papel) => ok.filter((p) => papel(catDe(p)) === r);
  const custo = (p: Produto) => itemPadrao(p).precoUnit;

  const qtd = new Map<string, number>();
  const add = (p: Produto, n = 1) => qtd.set(p.id, (qtd.get(p.id) ?? 0) + n);
  const total = () => [...qtd].reduce((s, [id, n]) => s + custo(produtos.find((p) => p.id === id)!) * n, 0);
  const cabe = (extra: number) => pref.orcamento == null || total() + extra <= pref.orcamento;

  // 1. Pratos principais até alimentar todo mundo
  const principais = porPapel("principal");
  let faltam = pref.pessoas;
  let guarda = 0;
  while (faltam > 0 && principais.length && guarda++ < 20) {
    const candidatos = principais
      .filter((p) => p.serve <= faltam)
      .sort((a, b) => {
        // preço por pessoa, com bônus para os mais pedidos e para combos maiores
        const nota = (p: Produto) =>
          custo(p) / p.serve - (p.tags.includes("mais_pedido") ? 3 : 0) - p.serve * 1.5 + ruido(p) * 40;
        return nota(a) - nota(b);
      });
    const escolhido = candidatos.find((p) => cabe(custo(p))) ?? candidatos[candidatos.length - 1];
    if (!escolhido) break;
    add(escolhido);
    faltam -= escolhido.serve;
  }

  // 2. Extras, nesta ordem, só se couberem
  const extras: Produto[] = [];
  const porcao = porPapel("porcao").sort((a, b) => custo(a) - custo(b) + ruido(a) - ruido(b));
  if (pref.pessoas >= 2 && porcao[0]) extras.push(...Array(Math.ceil(pref.pessoas / 3)).fill(porcao[variar % porcao.length]));
  const bebidas = porPapel("bebida").sort((a, b) => custo(a) - custo(b));
  if (pref.bebida && bebidas[0]) extras.push(...Array(pref.pessoas).fill(bebidas[0]));
  const doces = porPapel("sobremesa").sort((a, b) => custo(a) - custo(b) + ruido(a) - ruido(b));
  if (pref.sobremesa && doces[0]) extras.push(...Array(Math.ceil(pref.pessoas / 2)).fill(doces[0]));
  for (const p of extras) if (cabe(custo(p))) add(p);

  const itens = [...qtd].map(([id, n]) => itemPadrao(produtos.find((p) => p.id === id)!, n));
  const soma = itens.reduce((s, i) => s + i.precoUnit * i.qtd, 0);
  return {
    itens,
    total: soma,
    alimentaTodos: faltam <= 0,
    estourou: pref.orcamento != null && soma > pref.orcamento,
  };
}

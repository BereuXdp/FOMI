/**
 * Assistente do cardápio: entende perguntas por palavras-chave e faz perguntas
 * com opções para recomendar pratos. Não usa IA paga; tudo roda no navegador.
 */
import { ROTULO_TAG, brl, naCategoria } from "./formato";
import type { Categoria, Loja, Produto, Tag } from "./tipos";

export type Resposta = { texto: string; produtos?: Produto[]; opcoes?: string[] };

/** Etapa da conversa guiada "me recomenda um prato". */
export type Fluxo = null | { etapa: "tipo" } | { etapa: "preco"; categoriaId: string | null };

type Dados = { loja: Loja; produtos: Produto[]; categorias: Categoria[] };

export const SUGESTOES_INICIAIS = ["Me recomenda um prato", "O que é mais pedido?", "Algo para dividir", "Opções vegetarianas", "Quanto custa a entrega?"];

const TANTO_FAZ = "Tanto faz";
const FAIXAS: [string, number | null][] = [["Até R$ 30", 30], ["Até R$ 50", 50], ["Até R$ 80", 80], [TANTO_FAZ, null]];

const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const tem = (t: string, ...ps: string[]) => ps.some((p) => t.includes(p));

/** Ordena: mais pedidos primeiro, depois os que servem mais gente. */
const melhores = (ps: Produto[]) =>
  [...ps].sort((a, b) => Number(b.tags.includes("mais_pedido")) - Number(a.tags.includes("mais_pedido")) || b.serve - a.serve);

function categoriasPrincipais(categorias: Categoria[], produtos: Produto[]) {
  return categorias.filter((c) => !/bebida|drink|suco|sobremesa|doce/i.test(c.nome) && produtos.some((p) => naCategoria(p, c.id) && p.disponivel));
}

/** Resposta sobre um prato específico (botão "Dúvida"). */
export function sobrePrato(p: Produto, categorias: Categoria[]): Resposta {
  const partes = [`**${p.nome}** custa ${brl(p.preco)}${p.precoAntigo ? ` (antes ${brl(p.precoAntigo)})` : ""}.`];
  if (p.descricao) partes.push(p.descricao);
  if (p.serve > 1) partes.push(`Serve ${p.serve} pessoas.`);
  const tags = p.tags.filter((t) => t !== "mais_pedido" && ROTULO_TAG[t]).map((t) => ROTULO_TAG[t].toLowerCase());
  if (tags.length) partes.push(`É ${tags.join(", ")}.`);
  if (p.tags.includes("mais_pedido")) partes.push("É um dos mais pedidos da casa.");
  if (p.complementos.length) partes.push(`Dá para escolher: ${p.complementos.map((g) => g.nome.toLowerCase()).join(", ")}.`);
  if (!p.disponivel) partes.push("Hoje ele está esgotado.");
  const cat = categorias.find((c) => c.id === p.categoriaId)?.nome;
  return {
    texto: partes.join(" "),
    produtos: p.disponivel ? [p] : undefined,
    opcoes: ["Ele é picante?", "Tem opção vegetariana?", cat ? `Outros de ${cat}` : "Me recomenda um prato"],
  };
}

export function responder(entrada: string, d: Dados, fluxo: Fluxo, ultimo?: Produto): { resposta: Resposta; fluxo: Fluxo } {
  const t = norm(entrada);
  const disponiveis = d.produtos.filter((p) => p.disponivel);

  // ---- Conversa guiada ----
  if (fluxo?.etapa === "tipo") {
    const cat = d.categorias.find((c) => norm(c.nome) === t);
    if (cat || t === norm(TANTO_FAZ)) {
      return {
        fluxo: { etapa: "preco", categoriaId: cat?.id ?? null },
        resposta: { texto: "E quanto você quer gastar por pessoa?", opcoes: FAIXAS.map(([r]) => r) },
      };
    }
  }
  if (fluxo?.etapa === "preco") {
    const faixa = FAIXAS.find(([r]) => norm(r) === t);
    if (faixa) {
      let ps = disponiveis.filter((p) => !fluxo.categoriaId || naCategoria(p, fluxo.categoriaId));
      if (faixa[1]) ps = ps.filter((p) => p.preco / Math.max(1, p.serve) <= faixa[1]!);
      ps = melhores(ps).slice(0, 4);
      return {
        fluxo: null,
        resposta: ps.length
          ? { texto: "Separei estes para você:", produtos: ps, opcoes: ["Outra sugestão", "Algo para dividir", "Sobremesas"] }
          : { texto: "Nessa faixa não achei nada. Quer ver outras opções?", opcoes: ["Me recomenda um prato", "O que é mais pedido?"] },
      };
    }
  }

  // ---- Começar a conversa guiada ----
  if (tem(t, "recomend", "sugere", "sugest", "indica", "o que eu peco", "o que pedir", "escolher", "nao sei o que", "me ajuda")) {
    const cats = categoriasPrincipais(d.categorias, d.produtos);
    return { fluxo: { etapa: "tipo" }, resposta: { texto: "Bora! Que tipo de prato você prefere hoje?", opcoes: [...cats.map((c) => c.nome), TANTO_FAZ] } };
  }

  // ---- Saudação ----
  if (/^(oi|ola|opa|eai|e ai|bom dia|boa tarde|boa noite)\b/.test(t)) {
    return { fluxo, resposta: { texto: `Oi! Sou o assistente do ${d.loja.nome}. Posso recomendar pratos ou tirar dúvidas.`, opcoes: SUGESTOES_INICIAIS } };
  }

  // ---- Dúvidas sobre a loja ----
  if (tem(t, "horario", "abre", "fecha", "aberto", "funciona")) {
    return { fluxo, resposta: { texto: `${d.loja.aberta ? "Estamos abertos agora." : "Agora estamos fechados."} Funcionamos ${d.loja.horario}.` } };
  }
  if (tem(t, "entrega", "taxa", "frete", "demora", "tempo", "chega")) {
    return { fluxo, resposta: { texto: `A entrega leva ${d.loja.tempoEntrega} e custa ${brl(d.loja.taxaEntrega)}. O pedido mínimo é ${brl(d.loja.pedidoMinimo)}.${d.loja.aceitaRetirada ? " Também dá para retirar no balcão." : ""}` } };
  }
  if (tem(t, "endereco", "onde fica", "localiza", "retirar", "retirada")) {
    return { fluxo, resposta: { texto: `Ficamos em ${d.loja.endereco}.${d.loja.aceitaRetirada ? " Você pode retirar o pedido aqui." : ""}` } };
  }
  if (tem(t, "pagamento", "pagar", "pix", "cartao", "dinheiro", "troco")) {
    return { fluxo, resposta: { texto: "Aceitamos Pix, cartão e dinheiro. Se for em dinheiro, é só avisar de quanto precisa de troco." } };
  }
  if (tem(t, "whatsapp", "atendente", "falar com", "humano", "pessoa de verdade")) {
    return { fluxo, resposta: { texto: d.loja.whatsapp ? "Claro! Toque em “Falar com a loja” no topo do cardápio para chamar no WhatsApp." : "Para fazer o pedido ou falar com a gente, é só chamar o atendente." } };
  }

  // ---- Pergunta sobre um prato pelo nome ----
  const prato = d.produtos.find((p) => t.includes(norm(p.nome)) || (norm(p.nome).length > 4 && norm(p.nome).includes(t) && t.length > 4));
  const perguntaDetalhe = tem(t, "picante", "apimentad", "vegetarian", "lactose");
  if (prato && !perguntaDetalhe) return { fluxo: null, resposta: sobrePrato(prato, d.categorias) };

  // "Ele é picante?" depois de perguntar sobre um prato
  const alvo = prato ?? (/\b(ele|ela|esse|essa|dele|dela)\b/.test(t) ? ultimo : undefined);
  if (alvo && perguntaDetalhe) {
    const sim = (tag: Tag) => alvo.tags.includes(tag);
    const txt = tem(t, "picante", "apimentad")
      ? sim("picante") ? "Sim, " + alvo.nome + " é picante." : "Não, " + alvo.nome + " não é picante."
      : tem(t, "lactose")
        ? sim("sem_lactose") ? "Sim, " + alvo.nome + " é sem lactose." : "Não está marcado como sem lactose. Vale confirmar com a loja."
        : sim("vegetariano") ? "Sim, " + alvo.nome + " é vegetariano." : alvo.nome + " não é vegetariano.";
    return { fluxo: null, resposta: { texto: txt, opcoes: ["Opções vegetarianas", "Me recomenda um prato"] } };
  }

  // ---- Filtros por palavra ----
  let ps = disponiveis;
  let motivo = "";
  const filtrarTag = (tag: Tag, nome: string) => { ps = ps.filter((p) => p.tags.includes(tag)); motivo = nome; };

  const cat = d.categorias.find((c) => t.includes(norm(c.nome)) || t.includes(norm(c.nome).replace(/s$/, "")));
  if (cat) { ps = ps.filter((p) => naCategoria(p, cat.id)); motivo = `em ${cat.nome}`; }
  if (tem(t, "sobremesa", "doce")) { const c = d.categorias.find((c) => /sobremesa|doce/i.test(c.nome)); if (c) { ps = disponiveis.filter((p) => naCategoria(p, c.id)); motivo = "de sobremesa"; } }
  if (tem(t, "bebida", "beber", "refri", "suco")) { const c = d.categorias.find((c) => /bebida|drink|suco/i.test(c.nome)); if (c) { ps = disponiveis.filter((p) => naCategoria(p, c.id)); motivo = "para beber"; } }

  if (tem(t, "vegetarian", "vegano", "sem carne")) filtrarTag("vegetariano", "vegetarianas");
  if (tem(t, "lactose", "leite")) filtrarTag("sem_lactose", "sem lactose");
  if (tem(t, "sem pimenta", "nao picante", "nao apimentad")) { ps = ps.filter((p) => !p.tags.includes("picante")); motivo = "sem pimenta"; }
  else if (tem(t, "picante", "apimentad", "pimenta")) filtrarTag("picante", "picantes");
  if (tem(t, "mais pedido", "popular", "famoso", "carro chefe", "melhor", "top")) filtrarTag("mais_pedido", "que mais saem");
  if (tem(t, "novo", "novidade", "lancamento")) filtrarTag("novo", "novidades");
  if (tem(t, "dividir", "galera", "pessoas", "grupo", "compartilhar", "familia")) { ps = ps.filter((p) => p.serve > 1).sort((a, b) => b.serve - a.serve); motivo = "para dividir"; }

  const valor = t.match(/(\d+(?:[.,]\d+)?)\s*(reais|conto|pila)?/);
  if (valor && tem(t, "ate", "menos de", "r$", "reais", "conto", "barato")) {
    const max = Number(valor[1].replace(",", "."));
    ps = ps.filter((p) => p.preco <= max).sort((a, b) => b.preco - a.preco);
    motivo = `até ${brl(max)}`;
  } else if (tem(t, "barato", "em conta", "economic", "mais em conta")) {
    ps = [...ps].sort((a, b) => a.preco - b.preco);
    motivo = "mais em conta";
  }

  if (motivo) {
    if (tem(t, "outra sugestao", "outro")) ps = [...ps].sort(() => Math.random() - 0.5);
    const lista = (motivo === "mais em conta" || motivo.startsWith("até") ? ps : melhores(ps)).slice(0, 4);
    return {
      fluxo: null,
      resposta: lista.length
        ? { texto: `Opções ${motivo}:`, produtos: lista, opcoes: ["Me recomenda um prato", "Algo para dividir", "Quanto custa a entrega?"] }
        : { texto: `Não encontrei opções ${motivo} no cardápio de hoje.`, opcoes: ["Me recomenda um prato", "O que é mais pedido?"] },
    };
  }

  if (tem(t, "outra sugestao")) {
    const lista = [...disponiveis].sort(() => Math.random() - 0.5).slice(0, 4);
    return { fluxo: null, resposta: { texto: "Que tal estes?", produtos: lista, opcoes: ["Me recomenda um prato", "Sobremesas"] } };
  }
  if (tem(t, "obrigad", "valeu", "brigad")) return { fluxo, resposta: { texto: "Imagina! Bom apetite 😋" } };

  return {
    fluxo,
    resposta: { texto: "Não entendi direito. Posso te ajudar com uma destas:", opcoes: SUGESTOES_INICIAIS },
  };
}

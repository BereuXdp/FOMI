import type { CampoVisivel, Escolha, Estilo, ItemCarrinho, Loja, Pagamento, StatusPedido, Tag, TipoEntrega } from "./tipos";

/** Só endereço e WhatsApp aparecem sem o dono pedir. */
export const MOSTRAR_PADRAO: Record<CampoVisivel, boolean> = { endereco: true, whatsapp: true, horario: false, tempoEntrega: false, taxaEntrega: false, pedidoMinimo: false };
export const mostra = (loja: Pick<Loja, "mostrar">, c: CampoVisivel) => loja.mostrar?.[c] ?? MOSTRAR_PADRAO[c];
/** Texto do botão do banner quando o dono não escreve um. */
export const botaoBanner = (link: string) => (link.startsWith("prato:") ? "Ver prato" : link.startsWith("categoria:") ? "Ver opções" : "Saiba mais");
// "pop" foi trocado pelo Noturno
export const estiloDe = (loja: Pick<Loja, "estilo">) => ((loja.estilo as string) === "pop" ? "noturno" : loja.estilo ?? "delivery") as Estilo;

/** Nome de cada tema, como aparece no painel. */
export const NOME_ESTILO: Record<string, string> = { gourmet: "Gourmet", delivery: "Delivery", minimal: "Minimalista", noturno: "Noturno", bistro: "Bistrô", vitrine: "Vitrine" };

/** O prato aparece nesta categoria (principal ou uma das outras)? */
export const naCategoria = (p: { categoriaId: string; outrasCategorias?: string[] }, categoriaId: string) =>
  p.categoriaId === categoriaId || !!p.outrasCategorias?.includes(categoriaId);

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** 12 letras aleatórias de verdade (getRandomValues funciona também fora de https). */
export const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");

export const codigoGrupo = () => {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => letras[Math.floor(Math.random() * letras.length)]).join("");
};

export const somaItens = (itens: ItemCarrinho[]) => itens.reduce((s, i) => s + i.precoUnit * i.qtd, 0);

export const descreverEscolhas = (e: Escolha[]) =>
  e.map((x) => (x.qtd > 1 ? `${x.qtd}x ${x.nome}` : x.nome)).join(", ");

/** Etiquetas que toda loja já tem. Os ícones ficam em etiquetas.tsx. */
export const ROTULO_TAG: Record<Tag, string> = {
  mais_pedido: "Mais pedido",
  novo: "Novo",
  vegetariano: "Vegetariano",
  vegano: "Vegano",
  picante: "Picante",
  sem_lactose: "Sem lactose",
  sem_gluten: "Sem glúten",
  contem_gluten: "Contém glúten",
  contem_lactose: "Contém lactose",
  contem_ovo: "Contém ovo",
  contem_castanhas: "Contém castanhas ou amendoim",
  frutos_do_mar: "Frutos do mar",
  contem_soja: "Contém soja",
};

export const ROTULO_STATUS: Record<StatusPedido, string> = {
  novo: "Recebido",
  preparo: "Em preparo",
  pronto: "Pronto",
  a_caminho: "Saiu para entrega",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const ROTULO_PAGAMENTO: Record<Pagamento, string> = {
  pix: "Pix",
  cartao: "Cartão na entrega",
  dinheiro: "Dinheiro",
};

export const ROTULO_TIPO: Record<TipoEntrega, string> = {
  entrega: "Entrega",
  retirada: "Retirada",
  mesa: "Mesa",
};

export const hora = (t: number) =>
  new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export const CORES_PESSOA = ["#D9342B", "#1C7ED6", "#2F9E44", "#AE3EC9", "#F08C00", "#0CA678", "#E64980", "#5C7CFA"];

/** (11) 91234-5678 enquanto digita; números de fora (com +) ficam como estão. */
export function fone(v: string) {
  if (v.trim().startsWith("+")) return v;
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
}

/** Nome sem acento, minúsculo e com um espaço só, para comparar pratos. */
export function chaveNome(nome: string) {
  return nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Índice do prato igual na lista: pelo código quando os dois têm, senão pelo nome. -1 = prato novo. */
export function acharPratoIgual(lista: { nome: string; codigo?: string }[], p: { nome: string; codigo?: string }) {
  if (p.codigo) {
    const i = lista.findIndex((x) => x.codigo && x.codigo.trim().toLowerCase() === p.codigo!.trim().toLowerCase());
    if (i >= 0) return i;
  }
  const k = chaveNome(p.nome);
  return lista.findIndex((x) => chaveNome(x.nome) === k);
}

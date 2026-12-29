// Planos e preços: trocar aqui muda a landing page, o painel e a tela de assinatura.

export type Plano = "gratis" | "pro";

/**
 * Fase 1: o Fomi é só cardápio. Com false, ninguém tem o Pro (nem recebe pedidos) e a tela de plano mostra "em breve".
 * Ligar só quando a cobrança existir: é ela que grava o plano "pro" na loja.
 */
export const PRO_ABERTO = false;
export type Ciclo = "mensal" | "anual";

export const PRECO_PRO: Record<Ciclo, { mes: number; total: number; nota: string }> = {
  mensal: { mes: 89, total: 89, nota: "cobrado todo mês" },
  anual: { mes: 69, total: 828, nota: "R$ 828 por ano, 2 meses e meio de desconto" },
};

/** O que cada plano tem. `gratis` pode ser true, false ou um texto curto ("só hoje"). */
export const COMPARATIVO: { grupo: string; itens: { t: string; gratis: boolean | string; pro: boolean | string }[] }[] = [
  {
    grupo: "Cardápio digital",
    itens: [
      { t: "Cardápio digital com a cara da sua marca", gratis: true, pro: true },
      { t: "Importar cardápio de PDF, planilha, Word ou texto", gratis: true, pro: true },
      { t: "Link e QR code do cardápio, com o final do link que você quiser", gratis: true, pro: true },
      { t: "Etiquetas com ícone (alérgenos, vegano, picante…)", gratis: true, pro: true },
      { t: "Quantas pessoas abriram o cardápio", gratis: true, pro: true },
      { t: "Modo reels para ver os pratos", gratis: true, pro: true },
      { t: "Assistente que tira dúvidas e recomenda pratos", gratis: true, pro: true },
    ],
  },
  {
    grupo: "Pedidos",
    itens: [
      { t: "Pedidos pelo cardápio, sem comissão", gratis: false, pro: true },
      { t: "Pedido em grupo com conta dividida", gratis: false, pro: true },
      { t: "QR code por mesa: o pedido chega dizendo a mesa", gratis: false, pro: true },
      { t: "Monta pra mim", gratis: false, pro: true },
      { t: "Quadro de pedidos com aviso sonoro", gratis: false, pro: true },
      { t: "Cliente acompanha o pedido pelo celular", gratis: false, pro: true },
      { t: "Botões para falar com a loja (WhatsApp e ligar)", gratis: false, pro: true },
    ],
  },
  {
    grupo: "Gestão",
    itens: [
      { t: "Dashboard de vendas", gratis: false, pro: true },
      { t: "Produtos mais vendidos e horários de pico", gratis: false, pro: true },
      { t: "Clientes que voltam", gratis: false, pro: true },
    ],
  },
  {
    grupo: "Delivery",
    itens: [
      { t: "Mapa das entregas e app do entregador", gratis: false, pro: true },
      { t: "Cliente vê o motoboy chegando", gratis: false, pro: true },
    ],
  },
  {
    grupo: "Integrações",
    itens: [
      { t: "iFood: abrir e fechar junto, puxar o cardápio", gratis: false, pro: true },
      { t: "Webhook para outros sistemas", gratis: false, pro: true },
      { t: "API própria", gratis: false, pro: true },
      { t: "Sem o selo do sistema e sem propaganda no cardápio", gratis: false, pro: true },
    ],
  },
];

/** Recursos pagos, com o texto que aparece na tela de "assine o Pro". */
export const RECURSOS_PRO = {
  mesas: { titulo: "QR code por mesa", texto: "Um QR code para cada mesa: o pedido chega no painel dizendo de qual mesa veio. Vem junto com os pedidos pelo cardápio. Por enquanto, use o QR code do cardápio em Link e QR code." },
  pedidos: { titulo: "Pedidos pelo cardápio", texto: "O cliente monta a sacola e envia o pedido pelo cardápio, no delivery, na retirada ou na mesa. Vem junto o pedido em grupo, o Monta pra mim e o quadro de pedidos com aviso sonoro." },
  dashboard: { titulo: "Dashboard completo", texto: "Veja quanto vendeu na semana e no mês, o que mais sai, os horários de pico e quem volta a pedir." },
  entregas: { titulo: "Entregas com mapa", texto: "Veja cada motoboy no mapa, despache pedidos e deixe o cliente acompanhar a entrega chegando." },
  integracoes: { titulo: "Integrações", texto: "Abra e feche a loja junto com o iFood, puxe o cardápio de lá e conecte outros sistemas por webhook e API." },
} as const;
export type RecursoPro = keyof typeof RECURSOS_PRO;

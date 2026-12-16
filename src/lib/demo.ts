import type { Categoria, Entregador, GrupoComplemento, Integracoes, Loja, Produto } from "./tipos";

export const ENTREGADORES_DEMO: Entregador[] = [
  { id: "e-carlos", nome: "Carlos", telefone: "5511988887777", veiculo: "Moto · FXK2B41", cor: "#1C7ED6", ativo: true },
  { id: "e-juliana", nome: "Juliana", telefone: "5511977776666", veiculo: "Moto · GHT7C12", cor: "#AE3EC9", ativo: true },
  { id: "e-rafael", nome: "Rafael", telefone: "5511966665555", veiculo: "Bike", cor: "#2F9E44", ativo: false },
];

export const INTEGRACOES_INICIAIS: Integracoes = {
  ifood: { ativo: false, demo: true, clientId: "", clientSecret: "", merchantId: "", sincronizarStatus: true },
  webhook: { ativo: false, url: "", eventos: ["pedido.novo", "pedido.status", "loja.status"] },
  api: {},
};

const u = (id: string) => `https://images.unsplash.com/${id}?w=600&q=70&auto=format&fit=crop`;

export const LOJA_DEMO: Loja = {
  slug: "brasa-e-pao",
  nome: "Brasa & Pão",
  descricao: "Hambúrguer artesanal na brasa, batatas e sobremesas da casa.",
  cor: "#E8590C",
  logoEmoji: "🔥",
  capa: u("photo-1555396273-367ea4eb4db5"),
  tema: { layout: "lista", fonte: "moderna", cantos: "arredondado", fundo: "claro" },
  recursos: { destaques: true, grupo: true, montaPraMim: true, busca: true, reels: true, assistente: true },
  whatsapp: "5511999999999",
  endereco: "Rua das Brasas, 120 - Centro",
  local: { lat: -23.5614, lng: -46.6559 },
  aberta: true,
  horario: "Ter a Dom, 18h às 23h30",
  tempoEntrega: "35-50 min",
  taxaEntrega: 6,
  pedidoMinimo: 25,
  aceitaRetirada: true,
  mesas: 12,
  pedidosOnline: true,
};

export const CATEGORIAS_DEMO: Categoria[] = [
  { id: "c-burger", nome: "Hambúrgueres" },
  { id: "c-combo", nome: "Combos para dividir" },
  { id: "c-porcao", nome: "Porções" },
  { id: "c-bebida", nome: "Bebidas" },
  { id: "c-doce", nome: "Sobremesas" },
];

const ponto: GrupoComplemento = {
  id: "g-ponto",
  nome: "Ponto da carne",
  min: 1,
  max: 1,
  opcoes: [
    { id: "o-mal", nome: "Mal passado", preco: 0 },
    { id: "o-ao", nome: "Ao ponto", preco: 0 },
    { id: "o-bem", nome: "Bem passado", preco: 0 },
  ],
};

const adicionais: GrupoComplemento = {
  id: "g-adic",
  nome: "Adicionais",
  min: 0,
  max: 4,
  opcoes: [
    { id: "o-bacon", nome: "Bacon crocante", preco: 5 },
    { id: "o-queijo", nome: "Queijo extra", preco: 4 },
    { id: "o-ovo", nome: "Ovo", preco: 3 },
    { id: "o-cebola", nome: "Cebola caramelizada", preco: 3.5 },
  ],
};

const molhos: GrupoComplemento = {
  id: "g-molho",
  nome: "Molho da casa",
  min: 0,
  max: 2,
  opcoes: [
    { id: "o-maio", nome: "Maionese verde", preco: 0 },
    { id: "o-barbecue", nome: "Barbecue defumado", preco: 0 },
    { id: "o-picante", nome: "Picante de pimenta", preco: 2 },
  ],
};

const tamanhoBebida: GrupoComplemento = {
  id: "g-tam",
  nome: "Tamanho",
  min: 1,
  max: 1,
  opcoes: [
    { id: "o-lata", nome: "Lata 350 ml", preco: 0 },
    { id: "o-2l", nome: "Garrafa 2 L", preco: 8 },
  ],
};

export const PRODUTOS_DEMO: Produto[] = [
  {
    id: "p-classico", categoriaId: "c-burger", nome: "Clássico na Brasa",
    descricao: "Pão brioche, blend 160 g, queijo prato, alface, tomate e maionese da casa.",
    preco: 32.9, foto: u("photo-1568901346375-23c9450c58cd"), emoji: "🍔", serve: 1,
    tags: ["mais_pedido"], disponivel: true, complementos: [ponto, adicionais, molhos],
  },
  {
    id: "p-bacon", categoriaId: "c-burger", nome: "Bacon Duplo",
    descricao: "Dois blends de 120 g, muito cheddar, bacon crocante e cebola caramelizada.",
    preco: 42.9, precoAntigo: 46.9, foto: u("photo-1553979459-d2229ba7433b"), emoji: "🥓", serve: 1,
    tags: ["mais_pedido"], disponivel: true, complementos: [ponto, adicionais, molhos],
  },
  {
    id: "p-pimenta", categoriaId: "c-burger", nome: "Diablo",
    descricao: "Blend 160 g, pepper jack, jalapeño e molho picante de pimenta defumada.",
    preco: 36.9, foto: u("photo-1550547660-d9450f859349"), emoji: "🌶️", serve: 1,
    tags: ["picante", "novo"], disponivel: true, complementos: [ponto, adicionais],
  },
  {
    id: "p-veg", categoriaId: "c-burger", nome: "Verde da Horta",
    descricao: "Burger de grão-de-bico e cogumelos, rúcula, tomate assado e maionese verde vegana.",
    preco: 34.9, foto: u("photo-1520072959219-c595dc870360"), emoji: "🥬", serve: 1,
    tags: ["vegetariano", "sem_lactose"], disponivel: true, complementos: [molhos],
  },
  {
    id: "p-combo2", categoriaId: "c-combo", nome: "Combo Casal",
    descricao: "2 Clássicos na Brasa, 1 batata grande e 2 refrigerantes lata.",
    preco: 89.9, precoAntigo: 101.6, foto: u("photo-1571091718767-18b5b1457add"), emoji: "🍟", serve: 2,
    tags: ["mais_pedido"], disponivel: true, complementos: [ponto],
  },
  {
    id: "p-combo4", categoriaId: "c-combo", nome: "Combo Galera",
    descricao: "4 hambúrgueres à escolha da casa, 2 batatas grandes, onion rings e refri 2 L.",
    preco: 169.9, precoAntigo: 196, foto: u("photo-1561758033-d89a9ad46330"), emoji: "🎉", serve: 4,
    tags: [], disponivel: true, complementos: [],
  },
  {
    id: "p-batata", categoriaId: "c-porcao", nome: "Batata Rústica",
    descricao: "Batata com casca, alecrim e páprica. Acompanha maionese da casa.",
    preco: 22.9, foto: u("photo-1573080496219-bb080dd4f877"), emoji: "🍟", serve: 2,
    tags: ["vegetariano"], disponivel: true, complementos: [],
  },
  {
    id: "p-onion", categoriaId: "c-porcao", nome: "Onion Rings",
    descricao: "Anéis de cebola empanados e crocantes, com barbecue defumado.",
    preco: 24.9, foto: u("photo-1639024471283-03518883512d"), emoji: "🧅", serve: 2,
    tags: ["vegetariano"], disponivel: true, complementos: [],
  },
  {
    id: "p-refri", categoriaId: "c-bebida", nome: "Refrigerante",
    descricao: "Cola, guaraná ou laranja.",
    preco: 7, foto: u("photo-1554866585-cd94860890b7"), emoji: "🥤", serve: 1,
    tags: ["vegetariano", "sem_lactose"], disponivel: true, complementos: [tamanhoBebida],
  },
  {
    id: "p-suco", categoriaId: "c-bebida", nome: "Suco natural",
    descricao: "Laranja, limão ou maracujá. 500 ml.",
    preco: 11, foto: u("photo-1600271886742-f049cd451bba"), emoji: "🍊", serve: 1,
    tags: ["vegetariano", "sem_lactose"], disponivel: true, complementos: [],
  },
  {
    id: "p-brownie", categoriaId: "c-doce", nome: "Brownie com sorvete",
    descricao: "Brownie quente de chocolate meio amargo com sorvete de creme.",
    preco: 19.9, foto: u("photo-1606313564200-e75d5e30476c"), emoji: "🍫", serve: 1,
    tags: ["vegetariano"], disponivel: true, complementos: [],
  },
  {
    id: "p-milk", categoriaId: "c-doce", nome: "Milkshake de Ninho",
    descricao: "400 ml, cremoso, com calda de Nutella.",
    preco: 21.9, foto: u("photo-1572490122747-3968b75cc699"), emoji: "🥛", serve: 1,
    tags: ["vegetariano", "novo"], disponivel: false, complementos: [],
  },
];

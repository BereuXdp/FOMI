import type { Ciclo, Plano } from "./planos";

/** Etiqueta do prato: id de uma padrão (ROTULO_TAG) ou de uma que a loja criou. */
export type Tag = string;
export type Etiqueta = { id: string; nome: string; icone: string };

export type Opcao = { id: string; nome: string; preco: number };

export type GrupoComplemento = {
  id: string;
  nome: string; // ex.: "Escolha o ponto da carne"
  min: number; // 0 = opcional
  max: number;
  opcoes: Opcao[];
};

export type Produto = {
  id: string;
  categoriaId: string;
  codigo?: string; // código do produto no PDV / cardápio impresso
  nome: string;
  descricao: string;
  preco: number;
  precoAntigo?: number;
  foto?: string;
  emoji: string; // usado quando não há foto
  serve: number; // quantas pessoas
  tags: Tag[];
  disponivel: boolean;
  complementos: GrupoComplemento[];
};

export type Categoria = { id: string; nome: string };

export type Tema = {
  layout: "lista" | "grade" | "destaque"; // como os produtos aparecem
  fonte: "moderna" | "classica" | "arredondada";
  cantos: "arredondado" | "reto";
  fundo: "claro" | "creme" | "escuro";
};

export type Recursos = { destaques: boolean; grupo: boolean; montaPraMim: boolean; busca: boolean; reels: boolean; assistente: boolean };

export type Loja = {
  slug: string;
  nome: string;
  descricao: string;
  cor: string;
  logoEmoji: string;
  logo?: string; // imagem (data URL ou link)
  capa: string;
  tema: Tema;
  recursos: Recursos;
  whatsapp: string; // só números, com DDI
  endereco: string;
  local: Ponto; // ponto da loja no mapa (de onde saem as entregas)
  aberta: boolean;
  horario: string;
  tempoEntrega: string;
  taxaEntrega: number;
  pedidoMinimo: number;
  aceitaRetirada: boolean;
  mesas: number;
  /** Cliente monta a sacola e envia o pedido pelo cardápio (só no Pro). Desligado = cardápio só para ver. */
  pedidosOnline: boolean;
  /** etiquetas criadas pela loja (as padrão não ficam aqui) */
  etiquetas?: Etiqueta[];
};

export type Escolha = { grupoId: string; opcaoId: string; nome: string; preco: number; qtd: number };

export type ItemCarrinho = {
  uid: string;
  produtoId: string;
  nome: string;
  precoUnit: number; // já com complementos
  qtd: number;
  escolhas: Escolha[];
  obs: string;
  participanteId?: string;
};

export type Participante = { id: string; nome: string; cor: string };

export type GrupoPedido = {
  codigo: string;
  donoId: string;
  participantes: Participante[];
  itens: ItemCarrinho[];
  prontos: string[]; // participantes que marcaram "terminei"
  status: "aberto" | "enviado" | "cancelado";
  pedidoId?: string;
  criadoEm: number;
};

export type TipoEntrega = "entrega" | "retirada" | "mesa";
export type Pagamento = "pix" | "cartao" | "dinheiro";
export type StatusPedido = "novo" | "preparo" | "pronto" | "a_caminho" | "concluido" | "cancelado";

// ---------------------------------------------------------------- entregas
export type Ponto = { lat: number; lng: number };

export type Entregador = {
  id: string;
  nome: string;
  telefone: string;
  veiculo: string; // "Moto · ABC1D23"
  cor: string;
  ativo: boolean; // trabalhando hoje
  posicao?: Ponto & { em: number; origem: "gps" | "simulado" };
};

// ---------------------------------------------------------------- integrações
export type EventoWebhook = "pedido.novo" | "pedido.status" | "loja.status" | "cardapio.alterado";

export type Integracoes = {
  ifood: {
    ativo: boolean;
    demo: boolean; // simula o iFood (para apresentar sem credenciais)
    clientId: string;
    clientSecret: string;
    merchantId: string;
    sincronizarStatus: boolean;
    nomeLoja?: string;
    interrupcaoId?: string;
    estado?: string;
    ultimaSync?: number;
  };
  webhook: { ativo: boolean; url: string; eventos: EventoWebhook[] };
  api: { chave?: string };
};

export type LogIntegracao = { id: string; em: number; origem: string; texto: string; ok: boolean };

export type Pedido = {
  id: string;
  numero: number;
  criadoEm: number;
  cliente: string;
  telefone: string;
  tipo: TipoEntrega;
  mesa?: number;
  endereco?: string;
  pagamento: Pagamento;
  trocoPara?: number;
  itens: ItemCarrinho[];
  subtotal: number;
  taxa: number;
  total: number;
  status: StatusPedido;
  historico: { status: StatusPedido; em: number }[];
  grupo?: { participantes: Participante[]; divisao: "cada_um" | "igual" };
  destino?: Ponto; // onde o cliente está (endereço localizado no mapa)
  entregadorId?: string;
};

export type Assinatura = { plano: Plano; ciclo: Ciclo; desde?: number };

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
  /** categoria principal (onde o prato é arrastado) */
  categoriaId: string;
  /** outras categorias onde o mesmo prato também aparece (ex.: Promoção relâmpago) */
  outrasCategorias?: string[];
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

/** Categoria que só aparece em certos dias e horas (promoção). `termina` = "AAAA-MM-DDTHH:MM" em Brasília. */
export type Quando = { dias: number[]; de: string; ate: string; termina?: string };
/** `aviso` = recado embaixo do nome, ex.: "Válido de segunda a sexta". */
export type Categoria = { id: string; nome: string; quando?: Quando; aviso?: string };

/** Banner do topo. `link` = "prato:<id>", "categoria:<id>" ou um site (https). `botao` = texto do botão, só aparece com link. */
export type Banner = { id: string; foto: string; titulo?: string; link?: string; botao?: string; /** sem isso, fica no início */ lugar?: "fim"; /** só na prévia: o que está sendo montado agora, o carrossel para nele */ foco?: true; /** feito no "Criar banner": guarda as escolhas para editar depois */ arte?: import("./arteBanner").ArteBanner };

/** Um turno do dia, "HH:MM". Fecha antes de abrir = passa da meia-noite. */
export type Turno = { abre: string; fecha: string };
/** Índice 0 = domingo … 6 = sábado; null = fechado no dia. */
export type Horarios = (Turno | null)[];

export type Tema = {
  layout: "lista" | "grade" | "destaque"; // como os produtos aparecem
  fonte: "moderna" | "classica" | "arredondada";
  cantos: "arredondado" | "reto";
  fundo: "claro" | "creme" | "escuro";
};

export type Recursos = { destaques: boolean; grupo: boolean; montaPraMim: boolean; busca: boolean; reels: boolean; assistente: boolean };

/** Fonte da marca: do Google Fonts (`nome`) ou um arquivo que o dono enviou (`url`). */
export type FonteLoja = { nome: string; url?: string };

/** Visual do cardápio: "gourmet" (restaurante, elegante) ou "delivery" (jeito de app de pedidos). */
export type Estilo = "gourmet" | "delivery" | "minimal" | "noturno" | "bistro" | "vitrine";
/** Informações da loja que o dono escolhe mostrar ou não no cardápio. */
export type CampoVisivel = "endereco" | "whatsapp" | "horario" | "tempoEntrega" | "taxaEntrega" | "pedidoMinimo";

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
  /** abre e fecha sozinha seguindo `horarios` (aí `aberta` vira uma pausa) */
  horarioAuto?: boolean;
  horarios?: Horarios;
  /** calculado no servidor para o cliente: "hoje às 18h" quando está fechada */
  abreEm?: string;
  /** banners que passam no topo do cardápio */
  banners?: Banner[];
  /** Wi-Fi dos clientes: fica público para quem abre o cardápio */
  wifi?: { rede: string; senha: string };
  pagamentos?: string[];
  /** etiquetas criadas pela loja (as padrão não ficam aqui) */
  etiquetas?: Etiqueta[];
  /** sem valor = delivery (cardápios criados antes do tema existir) */
  estilo?: Estilo;
  /** o que o cliente vê; o que faltar segue MOSTRAR_PADRAO */
  mostrar?: Partial<Record<CampoVisivel, boolean>>;
  /** cores do tema Gourmet (sem valor = Floresta) */
  paleta?: { escura: string; destaque: string };
  /** fonte do nome da loja e dos títulos (sem valor = a do tema) */
  fonte?: FonteLoja;
  /** história do restaurante (aparece no PDF) */
  historia?: { texto: string; foto?: string };
  /** quem o restaurante apresenta no PDF: chef, dono, família */
  apresentacao?: { nome: string; cargo: string; texto: string; foto?: string };
  /** últimas escolhas do cardápio em PDF */
  pdf?: Partial<OpcoesPdf>;
};

export type PartePdf = "capa" | "historia" | "apresentacao" | "fotoSecao" | "fotoPrato" | "descricao" | "codigo" | "selos" | "contato" | "paginaPorCategoria";
export type OpcoesPdf = {
  fundo: string;
  escura: string;
  destaque: string;
  /** fonte dos títulos: uma das prontas; vazio = a da loja */
  fonte: string;
  colunas: 1 | 2;
  mostrar: Partial<Record<PartePdf, boolean>>;
  /** categorias que ficam fora do PDF */
  fora: string[];
  rodape: string;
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

/** `proAte`: Pro liberado pelo admin até essa data (ms), mesmo com o Pro fechado para venda. */
export type Assinatura = { plano: Plano; ciclo: Ciclo; desde?: number; proAte?: number };

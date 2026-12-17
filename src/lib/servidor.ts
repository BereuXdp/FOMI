import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { CATEGORIAS_DEMO, ENTREGADORES_DEMO, INTEGRACOES_INICIAIS, LOJA_DEMO, PRODUTOS_DEMO } from "./demo";
import { novoId, somaItens } from "./formato";
import { abertaAgora, agoraLocal, categoriaVisivel, proximaAbertura } from "./horario";
import { PRO_ABERTO } from "./planos";
import type { Assinatura, Categoria, Entregador, Escolha, Integracoes, ItemCarrinho, Loja, LogIntegracao, Pedido, Produto } from "./tipos";
import { q, transacao } from "./db";
import { enviarWebhook } from "./webhook";

/** O que fica guardado de cada loja (a coluna `dados`). */
export type Doc = {
  loja: Loja;
  categorias: Categoria[];
  produtos: Produto[];
  entregadores: Entregador[];
  integracoes: Integracoes;
  assinatura: Assinatura;
};
export type LinhaLoja = { id: number; slug: string; dados: Doc; ultimo_numero: number };

export const erro = (texto: string, status = 400) => NextResponse.json({ erro: texto }, { status });

// ------------------------------------------------------------------ senha e sessão

const scryptP = promisify(scrypt) as (s: string, sal: Buffer, n: number) => Promise<Buffer>;

export async function hashSenha(senha: string) {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await scryptP(senha, sal, 64)).toString("hex")}`;
}

export async function confereSenha(senha: string, guardada: string) {
  const [sal, h] = guardada.split(":");
  if (!sal || !h) return false;
  const calc = await scryptP(senha, Buffer.from(sal, "hex"), 64);
  return timingSafeEqual(calc, Buffer.from(h, "hex"));
}

const COOKIE = "fomi_sessao";
const DIAS = 30;

export async function abrirSessao(usuarioId: number) {
  const token = randomBytes(32).toString("base64url");
  await q("insert into sessoes (token, usuario_id) values ($1, $2)", [token, usuarioId]);
  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: DIAS * 86400 });
}

export async function fecharSessao() {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (token) await q("delete from sessoes where token = $1", [token]);
  c.delete(COOKIE);
}

export type Usuario = {
  id: number; email: string; nome: string; telefone: string; senha_trocada_em: string | null; senha: string;
  whatsapp: string; whatsapp_ok: boolean; pro_ate: Date | null; criado_em: Date;
  /** cardápio aberto nesta sessão (null = o primeiro) */
  loja_ativa: number | null;
};

/** Quem vê /admin: e-mails separados por vírgula na variável ADMIN_EMAILS. */
export const ehAdmin = (u: Pick<Usuario, "email">) =>
  (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean).includes(u.email.toLowerCase());

export async function usuarioAtual(): Promise<Usuario | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await q<Usuario>(
    `select u.*, s.loja_id as loja_ativa from sessoes s join usuarios u on u.id = s.usuario_id
     where s.token = $1 and s.criado_em > now() - interval '${DIAS} days'`,
    [token],
  );
  return u ?? null;
}

/** Dono logado (com WhatsApp confirmado) e o cardápio aberto na sessão; null = não entrou. */
export async function donoAtual() {
  const u = await usuarioAtual();
  if (!u?.whatsapp_ok) return null;
  const [l] = await q<LinhaLoja>("select * from lojas where usuario_id = $1 order by (id = $2) desc, id limit 1", [u.id, u.loja_ativa ?? 0]);
  return l ? { usuario: u, loja: l } : null;
}

/** Abre outro cardápio da conta nesta sessão (quem chama confere se é do dono). */
export async function trocarLojaAtiva(lojaId: number) {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) await q("update sessoes set loja_id = $1 where token = $2", [lojaId, token]);
}

export const contaPublica = (u: Omit<Usuario, "loja_ativa">) => ({
  email: u.email, nome: u.nome, telefone: u.telefone, senhaTrocadaEm: u.senha_trocada_em ? Number(u.senha_trocada_em) : undefined,
  whatsapp: u.whatsapp, whatsappOk: u.whatsapp_ok, admin: ehAdmin(u), teste: ehTeste(u),
});

/** A conta de teste só olha: o cardápio dela é o exemplo do site, então o painel não grava nada. */
export const ehTeste = (u: { email: string }) => u.email === EMAIL_TESTE;
export const erroTeste = () => erro("Na conta de teste nada fica salvo. Crie sua conta grátis para guardar o seu cardápio.", 403);

// ------------------------------------------------------------------ lojas

/** id difícil de adivinhar (os links do entregador e do pedido funcionam como senha). */
export const idForte = () => randomBytes(12).toString("base64url");

/** Loja de exemplo (conta de teste, e o botão "ver como fica com um cardápio de exemplo"). */
export function docDemo(slug: string, plano: Assinatura["plano"] = "gratis"): Doc {
  return {
    loja: { ...LOJA_DEMO, slug },
    categorias: CATEGORIAS_DEMO,
    produtos: PRODUTOS_DEMO,
    // cada loja tem os próprios entregadores (o id vai no link do celular deles)
    entregadores: ENTREGADORES_DEMO.map((e) => ({ ...e, id: idForte() })),
    integracoes: INTEGRACOES_INICIAIS,
    assinatura: { plano, ciclo: "anual", ...(plano === "pro" ? { desde: Date.now() } : {}) },
  };
}

const slugDe = (texto: string) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "loja";

/** Loja de quem acabou de criar a conta: vazia, com o nome e o resto para preencher. */
export function docVazio(slug: string, nome = "Minha loja"): Doc {
  return {
    loja: {
      ...LOJA_DEMO, slug, nome, descricao: "", logoEmoji: "🍽️", capa: "", whatsapp: "", endereco: "", horario: "",
      tempoEntrega: "", taxaEntrega: 0, pedidoMinimo: 0, mesas: 0, etiquetas: [], estilo: "gourmet",
    },
    categorias: [],
    produtos: [],
    entregadores: [],
    integracoes: INTEGRACOES_INICIAIS,
    assinatura: { plano: "gratis", ciclo: "anual" },
  };
}

export async function criarConta(c: PoolClient, email: string, senha: string, nome: string, slug?: string, plano?: Assinatura["plano"], whatsapp = "") {
  const { rows: [u] } = await c.query<{ id: number }>(
    "insert into usuarios (email, senha, nome, whatsapp, whatsapp_ok) values ($1, $2, $3, $4, $5) returning id",
    [email, await hashSenha(senha), nome, whatsapp, email === EMAIL_TESTE],
  );
  const s = slug ?? `${slugDe(nome)}-${randomBytes(3).toString("hex")}`;
  await c.query("insert into lojas (usuario_id, slug, dados) values ($1, $2, $3)", [u.id, s, slug === LOJA_DEMO.slug ? docDemo(s, plano) : docVazio(s)]);
  return u.id;
}

export const EMAIL_TESTE = "teste@cardapio.test";
export const MAX_CARDAPIOS = 10;

/** Mais um cardápio na conta (filial, evento…). `base` copia cardápio e aparência de outro. */
export async function novaLoja(usuarioId: number, nome: string, base?: Doc) {
  const slug = `${slugDe(nome)}-${randomBytes(3).toString("hex")}`;
  const vazio = docVazio(slug, nome);
  const [u] = await q<{ pro_ate: Date | null }>("select pro_ate from usuarios where id = $1", [usuarioId]);
  const doc: Doc = {
    ...vazio,
    ...(base && {
      loja: { ...base.loja, slug, nome, aberta: true },
      categorias: base.categorias,
      produtos: base.produtos,
    }),
    assinatura: { ...vazio.assinatura, ...(u?.pro_ate && { proAte: u.pro_ate.getTime() }) },
  };
  const [l] = await q<{ id: number }>("insert into lojas (usuario_id, slug, dados) values ($1, $2, $3) returning id", [usuarioId, slug, doc]);
  return l.id;
}

/** Conta de teste com o cardápio de exemplo (é a loja que aparece no site). Cria se faltar. */
export async function garantirDemo() {
  const [u] = await q<{ id: number }>("select id from usuarios where email = $1", [EMAIL_TESTE]);
  if (u) return u.id;
  try {
    return await transacao((c) => criarConta(c, EMAIL_TESTE, randomBytes(24).toString("hex"), "Conta de teste", LOJA_DEMO.slug, "pro"));
  } catch {
    // outra requisição criou ao mesmo tempo
    const [de] = await q<{ id: number }>("select id from usuarios where email = $1", [EMAIL_TESTE]);
    return de.id;
  }
}

/** Plano que vale agora (com o Pro fechado, todo mundo é Grátis). */
export const planoDe = (d: Doc): Assinatura["plano"] =>
  (d.assinatura.proAte ?? 0) > Date.now() || (PRO_ABERTO && d.assinatura.plano === "pro") ? "pro" : "gratis";
export const comPlano = (d: Doc): Doc => ({ ...d, assinatura: { ...d.assinatura, plano: planoDe(d) } });

/** O que o cliente pode ver da loja (sem integrações, chaves e telefones dos entregadores). */
/** O que o cliente vê agora: loja aberta pelo horário e só as categorias (promoções) dentro do horário delas. */
export function lojaPublica(d: Doc, a = agoraLocal()) {
  const categorias = d.categorias.filter((c) => categoriaVisivel(c, a));
  const ids = new Set(categorias.map((c) => c.id));
  const aberta = abertaAgora(d.loja, a);
  const abreEm = !aberta && d.loja.aberta && d.loja.horarioAuto ? proximaAbertura(d.loja.horarios ?? [], a) ?? undefined : undefined;
  return {
    loja: { ...d.loja, aberta, abreEm }, categorias, produtos: d.produtos.filter((p) => ids.has(p.categoriaId) || p.outrasCategorias?.some((c) => ids.has(c))),
    assinatura: { plano: planoDe(d), ciclo: d.assinatura.ciclo },
  };
}

export async function posicoesDa(lojaId: number) {
  const rows = await q<{ entregador_id: string; dados: Entregador["posicao"] }>("select entregador_id, dados from posicoes where loja_id = $1", [lojaId]);
  return Object.fromEntries(rows.map((r) => [r.entregador_id, r.dados]));
}

export const comPosicoes = (es: Entregador[], pos: Record<string, Entregador["posicao"]>) =>
  es.map((e) => (pos[e.id] ? { ...e, posicao: pos[e.id] } : e));

// ------------------------------------------------------------------ integrações do lado do servidor

export async function registrarLog(lojaId: number, origem: string, texto: string, ok = true) {
  const log: LogIntegracao = { id: novoId(), em: Date.now(), origem, texto, ok };
  await q("insert into logs (loja_id, dados) values ($1, $2)", [lojaId, log]);
}

export async function logsDa(lojaId: number) {
  const rows = await q<{ dados: LogIntegracao }>("select dados from logs where loja_id = $1 order by id desc limit 60", [lojaId]);
  return rows.map((r) => r.dados);
}

/** Avisa o webhook da loja (plano Pro). Roda em segundo plano: não segura a resposta. */
export function emitirNoServidor(lojaId: number, d: Doc, evento: "pedido.novo" | "pedido.status", dados: unknown) {
  const w = d.integracoes?.webhook;
  if (planoDe(d) !== "pro" || !w?.ativo || !w.url || !w.eventos.includes(evento)) return;
  enviarWebhook(w.url, evento, dados)
    .then((r) => registrarLog(lojaId, "Webhook", r.ok ? `${evento} enviado (resposta ${r.status})` : `${evento} falhou: ${r.erro ?? r.status}`, r.ok))
    .catch(() => {});
}

// ------------------------------------------------------------------ pedido

const TIPOS = ["entrega", "retirada", "mesa"] as const;
const PAGAMENTOS = ["pix", "cartao", "dinheiro"] as const;
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * Refaz o pedido com os preços do banco: o navegador manda só o que foi escolhido.
 * Devolve o pedido (sem número) ou a mensagem de erro para o cliente.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function montarPedido(d: Doc, b: any, itensDoGrupo?: ItemCarrinho[]): Omit<Pedido, "numero"> | string {
  const { loja, produtos } = lojaPublica(d);
  if (planoDe(d) !== "pro" || loja.pedidosOnline === false) return "Esta loja não recebe pedidos pelo cardápio.";
  if (!loja.aberta) return "A loja está fechada agora.";

  const tipo = TIPOS.find((t) => t === b?.tipo);
  const pagamento = PAGAMENTOS.find((p) => p === b?.pagamento);
  if (!tipo || !pagamento) return "Escolha como receber e como pagar.";
  if (tipo === "retirada" && !loja.aceitaRetirada) return "Esta loja não faz retirada.";
  const mesa = tipo === "mesa" ? Number(b.mesa) : undefined;
  if (mesa !== undefined && !(Number.isInteger(mesa) && mesa >= 1 && mesa <= loja.mesas)) return "Mesa inválida.";
  const cliente = texto(b.cliente, 80);
  const telefone = texto(b.telefone, 30);
  const endereco = tipo === "entrega" ? texto(b.endereco, 300) : undefined;
  if (cliente.length < 2) return "Diga seu nome.";
  if (tipo !== "mesa" && telefone.replace(/\D/g, "").length < 10) return "Informe um WhatsApp com DDD.";
  if (tipo === "entrega" && (endereco?.length ?? 0) < 8) return "Informe o endereço completo.";

  const pedidos: unknown[] = itensDoGrupo ?? (Array.isArray(b.itens) ? b.itens : []);
  if (!pedidos.length || pedidos.length > 100) return "A sacola está vazia.";
  const itens: ItemCarrinho[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const i of pedidos as any[]) {
    const p = produtos.find((x) => x.id === i?.produtoId); // promoção fora do horário não entra
    if (!p || !p.disponivel) return `${p?.nome ?? "Um prato"} não está mais disponível.`;
    const qtd = Number(i.qtd);
    if (!Number.isInteger(qtd) || qtd < 1 || qtd > 99) return "Quantidade inválida.";
    const escolhas: Escolha[] = [];
    for (const e of Array.isArray(i.escolhas) ? i.escolhas : []) {
      const g = p.complementos.find((x) => x.id === e?.grupoId);
      const o = g?.opcoes.find((x) => x.id === e?.opcaoId);
      const n = Number(e?.qtd ?? 1);
      if (!g || !o || !Number.isInteger(n) || n < 1) return `Revise as opções de ${p.nome}.`;
      escolhas.push({ grupoId: g.id, opcaoId: o.id, nome: o.nome, preco: o.preco, qtd: n });
    }
    for (const g of p.complementos) {
      const n = escolhas.filter((e) => e.grupoId === g.id).reduce((s, e) => s + e.qtd, 0);
      if (n < g.min || n > g.max) return `Revise "${g.nome}" em ${p.nome}.`;
    }
    const precoUnit = Math.round((p.preco + escolhas.reduce((s, e) => s + e.preco * e.qtd, 0)) * 100) / 100;
    itens.push({ uid: texto(i.uid, 40) || novoId(), produtoId: p.id, nome: p.nome, precoUnit, qtd, escolhas, obs: texto(i.obs, 200), participanteId: texto(i.participanteId, 40) || undefined });
  }

  const subtotal = somaItens(itens);
  if (subtotal < loja.pedidoMinimo) return `O pedido mínimo é de R$ ${loja.pedidoMinimo.toFixed(2).replace(".", ",")}.`;
  const taxa = tipo === "entrega" ? loja.taxaEntrega : 0;
  const troco = Number(b.trocoPara);
  const agora = Date.now();
  return {
    id: idForte(), criadoEm: agora, cliente, telefone, tipo, mesa, endereco, pagamento,
    trocoPara: pagamento === "dinheiro" && troco > 0 ? troco : undefined,
    itens, subtotal, taxa, total: subtotal + taxa, status: "novo", historico: [{ status: "novo", em: agora }],
  };
}

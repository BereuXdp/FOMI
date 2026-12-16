import { NextResponse } from "next/server";
import { q, transacao } from "@/lib/db";
import { aplicarNoGrupo, type AcaoGrupo } from "@/lib/grupo";
import { erro } from "@/lib/servidor";
import type { GrupoPedido } from "@/lib/tipos";

/**
 * Pedido em grupo: cada pessoa, no próprio celular, mexe no mesmo grupo guardado aqui.
 * Quem tem o código entra (é o link que se manda para a turma). Os preços são refeitos ao enviar o pedido.
 */
type Params = { params: Promise<{ codigo: string }> };
const LIMITE = { pessoas: 20, itens: 200 };

export async function GET(_: Request, { params }: Params) {
  const { codigo } = await params;
  const [g] = await q<{ dados: GrupoPedido }>("select dados from grupos where codigo = $1", [codigo]);
  return g ? NextResponse.json(g.dados) : erro("Grupo não encontrado.", 404);
}

/** Cria o grupo: { slug, grupo }. */
export async function PUT(req: Request, { params }: Params) {
  const { codigo } = await params;
  const { slug, grupo } = await req.json().catch(() => ({}));
  const g = grupo as GrupoPedido;
  if (!/^[A-Z0-9]{5}$/.test(codigo) || g?.codigo !== codigo || !Array.isArray(g.participantes) || !Array.isArray(g.itens) || g.participantes.length !== 1 || g.itens.length > LIMITE.itens)
    return erro("Grupo inválido.");
  const [l] = await q<{ id: number }>("select id from lojas where slug = $1", [String(slug)]);
  if (!l) return erro("Cardápio não encontrado.", 404);
  const novo: GrupoPedido = { ...g, donoId: g.participantes[0].id, prontos: [], status: "aberto", criadoEm: Date.now(), pedidoId: undefined };
  try {
    await q("insert into grupos (codigo, loja_id, dados) values ($1, $2, $3)", [codigo, l.id, novo]);
  } catch {
    return erro("Este código já existe. Tente de novo.", 409);
  }
  return NextResponse.json(novo);
}

/** Uma ação de alguém do grupo (entrar, adicionar, mudar quantidade, pronto, sair, cancelar). */
export async function POST(req: Request, { params }: Params) {
  const { codigo } = await params;
  const a = (await req.json().catch(() => null)) as AcaoGrupo | null;
  if (!a || !["entrar", "adicionar", "qtd", "pronto", "sair", "cancelar"].includes(a.tipo)) return erro("Ação inválida.");

  const r = await transacao(async (c) => {
    const { rows: [linha] } = await c.query<{ dados: GrupoPedido }>("select dados from grupos where codigo = $1 for update", [codigo]);
    if (!linha) return null;
    const g = aplicarNoGrupo(linha.dados, a);
    if (g.participantes.length > LIMITE.pessoas || g.itens.length > LIMITE.itens) return "cheio";
    await c.query("update grupos set dados = $1 where codigo = $2", [g, codigo]);
    return g;
  });
  if (r === null) return erro("Grupo não encontrado.", 404);
  if (r === "cheio") return erro("O grupo está cheio.");
  return NextResponse.json(r);
}

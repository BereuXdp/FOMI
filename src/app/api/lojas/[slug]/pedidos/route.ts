import { NextResponse } from "next/server";
import { transacao } from "@/lib/db";
import { emitirNoServidor, erro, montarPedido, type LinhaLoja } from "@/lib/servidor";
import type { GrupoPedido, Pedido } from "@/lib/tipos";

/**
 * O cliente faz o pedido. Os preços vêm do banco, não do navegador.
 * Pedido em grupo: manda { codigo, divisao } e os itens saem do grupo guardado no servidor.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await req.json().catch(() => null);
  if (!b) return erro("Dados inválidos.");

  const r = await transacao(async (c) => {
    // trava a linha da loja: o número do pedido sai em ordem, sem repetir
    const { rows: [l] } = await c.query<LinhaLoja>("select * from lojas where slug = $1 for update", [slug]);
    if (!l) return "Cardápio não encontrado.";

    let grupo: GrupoPedido | undefined;
    if (b.codigo) {
      const { rows: [g] } = await c.query<{ dados: GrupoPedido }>("select dados from grupos where codigo = $1 and loja_id = $2 for update", [String(b.codigo), l.id]);
      grupo = g?.dados;
      if (!grupo || grupo.status !== "aberto") return "Este pedido em grupo já foi enviado ou cancelado.";
    }

    const base = montarPedido(l.dados, b, grupo?.itens);
    if (typeof base === "string") return base;
    const pedido: Pedido = {
      ...base,
      numero: l.ultimo_numero + 1,
      grupo: grupo ? { participantes: grupo.participantes, divisao: b.divisao === "igual" ? "igual" : "cada_um" } : undefined,
    };
    await c.query("update lojas set ultimo_numero = $1 where id = $2", [pedido.numero, l.id]);
    await c.query("insert into pedidos (id, loja_id, criado_em, dados) values ($1, $2, $3, $4)", [pedido.id, l.id, pedido.criadoEm, pedido]);
    if (grupo) await c.query("update grupos set dados = $1 where codigo = $2", [{ ...grupo, status: "enviado", pedidoId: pedido.id }, grupo.codigo]);
    return { pedido, loja: l };
  });

  if (typeof r === "string") return erro(r, r === "Cardápio não encontrado." ? 404 : 400);
  const { pedido: p, loja } = r;
  emitirNoServidor(loja.id, loja.dados, "pedido.novo", {
    numero: p.numero, cliente: p.cliente, tipo: p.tipo, mesa: p.mesa, total: p.total, itens: p.itens.map((i) => ({ nome: i.nome, qtd: i.qtd, preco: i.precoUnit })),
  });
  return NextResponse.json(p);
}

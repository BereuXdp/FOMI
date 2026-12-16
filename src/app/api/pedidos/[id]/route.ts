import { NextResponse } from "next/server";
import { q, transacao } from "@/lib/db";
import { donoAtual, emitirNoServidor, erro, posicoesDa, type LinhaLoja } from "@/lib/servidor";
import type { Pedido, Ponto, StatusPedido } from "@/lib/tipos";

const STATUS: StatusPedido[] = ["novo", "preparo", "pronto", "a_caminho", "concluido", "cancelado"];

/** Acompanhamento do pedido (o link é o próprio id, difícil de adivinhar). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [r] = await q<{ dados: Pedido; loja_id: number; loja: LinhaLoja["dados"] }>(
    "select p.dados, p.loja_id, l.dados as loja from pedidos p join lojas l on l.id = p.loja_id where p.id = $1",
    [id],
  );
  if (!r) return erro("Pedido não encontrado.", 404);
  const p = r.dados;
  const e = p.status === "a_caminho" ? r.loja.entregadores.find((x) => x.id === p.entregadorId) : undefined;
  const entregador = e && { id: e.id, nome: e.nome, veiculo: e.veiculo, cor: e.cor, posicao: (await posicoesDa(r.loja_id))[e.id] };
  return NextResponse.json({ pedido: p, loja: r.loja.loja, entregador });
}

const ponto = (v: unknown): Ponto | undefined => {
  const p = v as Ponto;
  return p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 ? { lat: p.lat, lng: p.lng } : undefined;
};

/**
 * Muda o pedido. Quem pode o quê:
 * - dono da loja: status, entregador e destino;
 * - entregador do pedido ({ entregador: id }): marcar como entregue;
 * - quem tem o link: só gravar o destino no mapa, uma vez (o cliente, logo depois de pedir).
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const dono = await donoAtual();

  const r = await transacao(async (c) => {
    const { rows: [linha] } = await c.query<{ dados: Pedido; loja_id: number }>("select dados, loja_id from pedidos where id = $1 for update", [id]);
    if (!linha) return 404;
    const p = { ...linha.dados };
    const ehDono = dono?.loja.id === linha.loja_id;
    const ehEntregador = !!b.entregador && b.entregador === p.entregadorId;
    const agora = Date.now();
    const mudarStatus = (s: StatusPedido) => {
      p.status = s;
      p.historico = [...p.historico, { status: s, em: agora }];
    };

    if (ehDono) {
      if (STATUS.includes(b.status) && b.status !== p.status) mudarStatus(b.status);
      if (typeof b.entregadorId === "string") {
        if (!dono!.loja.dados.entregadores.some((e) => e.id === b.entregadorId)) return 400;
        p.entregadorId = b.entregadorId;
        if (p.status !== "a_caminho") mudarStatus("a_caminho");
      }
      if (b.destino !== undefined) p.destino = ponto(b.destino);
    } else if (ehEntregador) {
      if (b.status !== "concluido" || p.status !== "a_caminho") return 403;
      mudarStatus("concluido");
    } else {
      const destino = ponto(b.destino);
      if (!destino || p.destino || Object.keys(b).length !== 1) return 403;
      p.destino = destino;
    }
    await c.query("update pedidos set dados = $1 where id = $2", [p, id]);
    return { p, lojaId: linha.loja_id, ehEntregador };
  });

  if (r === 404) return erro("Pedido não encontrado.", 404);
  if (r === 403) return erro("Sem permissão para mudar este pedido.", 403);
  if (r === 400) return erro("Entregador não encontrado.");
  // o painel avisa o webhook das mudanças que ele faz; a do celular do entregador sai daqui
  if (r.ehEntregador) {
    const [l] = await q<LinhaLoja>("select * from lojas where id = $1", [r.lojaId]);
    emitirNoServidor(l.id, l.dados, "pedido.status", { pedido: r.p.numero, status: r.p.status });
  }
  return NextResponse.json(r.p);
}

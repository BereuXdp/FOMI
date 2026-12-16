import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { erro, posicoesDa, type LinhaLoja } from "@/lib/servidor";
import type { Entregador, Pedido } from "@/lib/tipos";

/** O id do entregador é o link que a loja manda para o celular dele. */
type Params = { params: Promise<{ id: string }> };

const lojaDoEntregador = async (id: string) =>
  (await q<LinhaLoja>("select * from lojas where dados->'entregadores' @> $1::jsonb", [JSON.stringify([{ id }])]))[0];

/** Tela do entregador: a loja, ele e a entrega em andamento. */
export async function GET(_: Request, { params }: Params) {
  const { id } = await params;
  const l = await lojaDoEntregador(id);
  const e = l?.dados.entregadores.find((x) => x.id === id);
  if (!l || !e) return erro("Entregador não encontrado.", 404);
  const [p] = await q<{ dados: Pedido }>(
    "select dados from pedidos where loja_id = $1 and dados->>'entregadorId' = $2 and dados->>'status' = 'a_caminho' order by criado_em limit 1",
    [l.id, id],
  );
  const posicao = (await posicoesDa(l.id))[id];
  return NextResponse.json({ loja: l.dados.loja, eu: { ...e, posicao }, pedido: p?.dados ?? null });
}

/** Posição nova (GPS do celular, ou a simulação do painel): { lat, lng, origem }. */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  if (!Number.isFinite(b.lat) || !Number.isFinite(b.lng) || Math.abs(b.lat) > 90 || Math.abs(b.lng) > 180) return erro("Posição inválida.");
  const l = await lojaDoEntregador(id);
  if (!l) return erro("Entregador não encontrado.", 404);
  const posicao: Entregador["posicao"] = { lat: b.lat, lng: b.lng, em: Date.now(), origem: b.origem === "gps" ? "gps" : "simulado" };
  await q(
    "insert into posicoes (entregador_id, loja_id, dados) values ($1, $2, $3) on conflict (entregador_id) do update set dados = excluded.dados, loja_id = excluded.loja_id",
    [id, l.id, posicao],
  );
  return NextResponse.json(posicao);
}

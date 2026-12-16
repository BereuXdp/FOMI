import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { usuarioAtual } from "@/lib/servidor";

const HOJE = "(now() at time zone 'America/Sao_Paulo')::date";

/**
 * Alguém abriu o cardápio: { visitante, mesa }, ou abriu um prato: { visitante, produto }.
 * `visitante` é um id guardado no navegador dele, para contar pessoas e não só aberturas.
 * O dono olhando o próprio cardápio não conta.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { visitante, mesa, produto } = await req.json().catch(() => ({}));
  if (typeof visitante !== "string" || !/^[a-z0-9]{6,40}$/.test(visitante)) return NextResponse.json({ ok: false }, { status: 400 });
  const [l] = await q<{ id: number; usuario_id: number; tem: boolean }>(
    "select id, usuario_id, dados->'produtos' @> jsonb_build_array(jsonb_build_object('id', $2::text)) as tem from lojas where slug = $1",
    [slug, typeof produto === "string" ? produto.slice(0, 60) : ""],
  );
  if (!l) return NextResponse.json({ ok: false }, { status: 404 });
  if ((await usuarioAtual())?.id === l.usuario_id) return NextResponse.json({ ok: true, contou: false });

  if (produto !== undefined) {
    if (!l.tem) return NextResponse.json({ ok: false }, { status: 400 });
    await q(
      `insert into vistas (loja_id, dia, produto_id) values ($1, ${HOJE}, $2)
       on conflict (loja_id, dia, produto_id) do update set n = vistas.n + 1`,
      [l.id, produto],
    );
    return NextResponse.json({ ok: true, contou: true });
  }

  await q(
    `insert into acessos (loja_id, dia, visitante, mesa) values ($1, ${HOJE}, $2, $3)
     on conflict (loja_id, dia, visitante) do update set n = acessos.n + 1, mesa = acessos.mesa or excluded.mesa`,
    [l.id, visitante, mesa === true],
  );
  await q(
    `insert into acessos_hora (loja_id, dia, hora) values ($1, ${HOJE}, extract(hour from now() at time zone 'America/Sao_Paulo'))
     on conflict (loja_id, dia, hora) do update set n = acessos_hora.n + 1`,
    [l.id],
  );
  return NextResponse.json({ ok: true, contou: true });
}

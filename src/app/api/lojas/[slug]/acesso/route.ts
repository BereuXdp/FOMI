import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { donoAtual } from "@/lib/servidor";

/**
 * Alguém abriu o cardápio: { visitante, mesa }. `visitante` é um id guardado no navegador dele,
 * para contar pessoas e não só aberturas. O dono olhando o próprio cardápio não conta.
 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { visitante, mesa } = await req.json().catch(() => ({}));
  if (typeof visitante !== "string" || !/^[a-z0-9]{6,40}$/.test(visitante)) return NextResponse.json({ ok: false }, { status: 400 });
  const [l] = await q<{ id: number }>("select id from lojas where slug = $1", [slug]);
  if (!l) return NextResponse.json({ ok: false }, { status: 404 });
  if ((await donoAtual())?.loja.id === l.id) return NextResponse.json({ ok: true, contou: false });
  await q(
    `insert into acessos (loja_id, dia, visitante, mesa) values ($1, (now() at time zone 'America/Sao_Paulo')::date, $2, $3)
     on conflict (loja_id, dia, visitante) do update set n = acessos.n + 1, mesa = acessos.mesa or excluded.mesa`,
    [l.id, visitante, mesa === true],
  );
  return NextResponse.json({ ok: true, contou: true });
}

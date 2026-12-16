import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { donoAtual, erro } from "@/lib/servidor";

/**
 * Lojas que querem saber quando o Pro abrir. Para ver a lista:
 * select l.slug, a.email, a.em from avisos_pro a join lojas l on l.id = a.loja_id order by a.em;
 */
export async function GET() {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  const [a] = await q<{ em: Date }>("select em from avisos_pro where loja_id = $1", [dono.loja.id]);
  return NextResponse.json({ em: a?.em ?? null });
}

export async function POST() {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  const [a] = await q<{ em: Date }>(
    "insert into avisos_pro (loja_id, email) values ($1, $2) on conflict (loja_id) do update set email = excluded.email returning em",
    [dono.loja.id, dono.usuario.email],
  );
  return NextResponse.json({ em: a.em });
}

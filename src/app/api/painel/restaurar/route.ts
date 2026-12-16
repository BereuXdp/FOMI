import { NextResponse } from "next/server";
import { transacao } from "@/lib/db";
import { docInicial, donoAtual, erro } from "@/lib/servidor";

/** Volta ao cardápio de exemplo: apaga cardápio, personalização e pedidos. O plano continua. */
export async function POST() {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  const { id, slug, dados } = dono.loja;
  await transacao(async (c) => {
    await c.query("update lojas set dados = $1, ultimo_numero = 100 where id = $2", [{ ...docInicial(slug), assinatura: dados.assinatura }, id]);
    for (const t of ["pedidos", "grupos", "posicoes", "logs"]) await c.query(`delete from ${t} where loja_id = $1`, [id]);
  });
  return NextResponse.json({ ok: true });
}

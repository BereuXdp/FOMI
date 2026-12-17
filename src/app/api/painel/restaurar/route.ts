import { NextResponse } from "next/server";
import { transacao } from "@/lib/db";
import { docDemo, donoAtual, erro, ehTeste, erroTeste } from "@/lib/servidor";

/** Volta ao cardápio de exemplo: apaga cardápio, personalização e pedidos. O plano continua. */
export async function POST() {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  const { id, slug, dados } = dono.loja;
  const demo = docDemo(slug);
  // o exemplo entra no tema que o cardápio já tem
  demo.loja.estilo = dados.loja.estilo;
  await transacao(async (c) => {
    await c.query("update lojas set dados = $1, ultimo_numero = 100 where id = $2", [{ ...demo, assinatura: dados.assinatura }, id]);
    for (const t of ["pedidos", "grupos", "posicoes", "logs"]) await c.query(`delete from ${t} where loja_id = $1`, [id]);
  });
  return NextResponse.json({ ok: true });
}

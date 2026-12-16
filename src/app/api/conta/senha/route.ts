import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { abrirSessao, confereSenha, contaPublica, EMAIL_TESTE, erro, hashSenha, usuarioAtual } from "@/lib/servidor";

/** { atual, nova } */
export async function POST(req: Request) {
  const u = await usuarioAtual();
  if (!u) return erro("Entre de novo.", 401);
  if (u.email === EMAIL_TESTE) return erro("A conta de teste não tem senha.", 403);
  const { atual, nova } = await req.json().catch(() => ({}));
  if (typeof nova !== "string" || nova.length < 6 || nova.length > 200) return erro("A nova senha precisa de 6 caracteres ou mais.");
  if (typeof atual !== "string" || !(await confereSenha(atual, u.senha))) return erro("A senha atual está errada.", 403);
  const [novo] = await q("update usuarios set senha = $1, senha_trocada_em = $2 where id = $3 returning *", [await hashSenha(nova), Date.now(), u.id]);
  // as outras sessões abertas desta conta caem; esta continua com uma sessão nova
  await q("delete from sessoes where usuario_id = $1", [u.id]);
  await abrirSessao(u.id);
  return NextResponse.json(contaPublica(novo));
}

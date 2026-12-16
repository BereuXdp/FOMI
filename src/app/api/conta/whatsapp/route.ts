import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { contaPublica, erro, usuarioAtual, type Usuario } from "@/lib/servidor";
import { mandarCodigo, numeroWhats } from "@/lib/whatsapp";

/** { whatsapp? } → guarda o número (se veio) e manda o código de confirmação. */
export async function POST(req: Request) {
  const atual = await usuarioAtual();
  if (!atual) return erro("Entre de novo.", 401);
  let u: Usuario = atual;
  const b = await req.json().catch(() => ({}));
  if (b.whatsapp !== undefined) {
    const numero = numeroWhats(b.whatsapp);
    if (!numero) return erro("Digite o WhatsApp com DDD, só números.");
    // trocar de número pede confirmação de novo
    if (numero !== u.whatsapp) [u] = await q<Usuario>("update usuarios set whatsapp = $1, whatsapp_ok = false where id = $2 returning *, null as loja_ativa", [numero, u.id]);
  }
  if (!u.whatsapp) return erro("Digite o seu WhatsApp.");
  if (u.whatsapp_ok) return NextResponse.json(contaPublica(u));
  const falha = await mandarCodigo(u.id, u.whatsapp);
  if (falha) return erro(falha, 429);
  return NextResponse.json(contaPublica(u));
}

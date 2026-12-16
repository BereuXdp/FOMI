import { NextResponse } from "next/server";
import { contaPublica, erro, usuarioAtual } from "@/lib/servidor";
import { conferirCodigo } from "@/lib/whatsapp";

/** { codigo } → confirma o WhatsApp da conta. */
export async function POST(req: Request) {
  const u = await usuarioAtual();
  if (!u) return erro("Entre de novo.", 401);
  const { codigo } = await req.json().catch(() => ({}));
  if (typeof codigo !== "string" || !/^\d{6}$/.test(codigo.replace(/\D/g, ""))) return erro("O código tem 6 números.");
  const falha = await conferirCodigo(u.id, codigo);
  if (falha) return erro(falha);
  return NextResponse.json(contaPublica({ ...u, whatsapp_ok: true }));
}

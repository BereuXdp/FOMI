import { NextResponse } from "next/server";
import { donoAtual, erro, registrarLog } from "@/lib/servidor";

/** Registro das integrações (iFood, webhook) feito pelo painel. */
export async function POST(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  const { origem, texto, ok } = await req.json().catch(() => ({}));
  if (typeof origem !== "string" || typeof texto !== "string") return erro("Dados inválidos.");
  await registrarLog(dono.loja.id, origem.slice(0, 40), texto.slice(0, 300), ok !== false);
  return NextResponse.json({ ok: true });
}

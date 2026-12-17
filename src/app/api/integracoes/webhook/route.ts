import { NextResponse } from "next/server";
import { donoAtual, erro, ehTeste, erroTeste } from "@/lib/servidor";
import { enviarWebhook } from "@/lib/webhook";

export async function POST(req: Request) {
  // só o painel dispara: sem login, a rota viraria um envio aberto para qualquer site
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  const { url, evento, dados } = await req.json().catch(() => ({}));
  const { http, ...r } = await enviarWebhook(url, evento, dados);
  return NextResponse.json(r, { status: http });
}

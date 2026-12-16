import { NextResponse } from "next/server";
import { donoAtual, erro } from "@/lib/servidor";
import { enviarWebhook } from "@/lib/webhook";

export async function POST(req: Request) {
  // só o painel dispara: sem login, a rota viraria um envio aberto para qualquer site
  if (!(await donoAtual())) return erro("Entre de novo.", 401);
  const { url, evento, dados } = await req.json().catch(() => ({}));
  const { http, ...r } = await enviarWebhook(url, evento, dados);
  return NextResponse.json(r, { status: http });
}

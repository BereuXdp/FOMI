import { NextResponse } from "next/server";

/**
 * Envia um evento para o webhook que a loja cadastrou (PDV, ERP, Zapier/Make/n8n...).
 * Só aceita https e recusa endereços da rede interna, para o servidor não virar ponte para dentro.
 */
const PRIVADO = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?|\[?fc|\[?fd)/i;

export async function POST(req: Request) {
  const { url, evento, dados } = await req.json().catch(() => ({}));
  let destino: URL;
  try { destino = new URL(url); } catch { return NextResponse.json({ erro: "Endereço inválido." }, { status: 400 }); }
  if (destino.protocol !== "https:") return NextResponse.json({ erro: "Use um endereço https://." }, { status: 400 });
  if (PRIVADO.test(destino.hostname) || destino.hostname.endsWith(".local") || destino.hostname.endsWith(".internal"))
    return NextResponse.json({ erro: "Endereço de rede interna não é permitido." }, { status: 400 });

  try {
    const r = await fetch(destino, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "cardapio-digital-webhook/1.0", "X-Evento": String(evento) },
      body: JSON.stringify({ evento, enviadoEm: new Date().toISOString(), dados }),
      signal: AbortSignal.timeout(6000),
      redirect: "manual",
    });
    return NextResponse.json({ ok: r.ok, status: r.status }, { status: r.ok ? 200 : 502 });
  } catch {
    return NextResponse.json({ erro: "O endereço não respondeu em 6 segundos." }, { status: 504 });
  }
}

import { NextResponse } from "next/server";

/**
 * Busca uma planilha do Google Sheets como CSV.
 * A planilha precisa estar compartilhada como "qualquer pessoa com o link".
 * Só aceita endereços do docs.google.com (evita virar proxy para qualquer site).
 */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url") ?? "";
  const m = url.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/);
  if (!m) return NextResponse.json({ erro: "Cole o link de uma planilha do Google (docs.google.com/spreadsheets/...)." }, { status: 400 });
  const gid = url.match(/[#&?]gid=(\d+)/)?.[1];
  const exportar = `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv${gid ? `&gid=${gid}` : ""}`;
  const r = await fetch(exportar, { redirect: "follow", cache: "no-store" });
  const tipo = r.headers.get("content-type") ?? "";
  if (!r.ok || tipo.includes("text/html"))
    return NextResponse.json({ erro: "A planilha não está pública. No Google Sheets: Compartilhar → Qualquer pessoa com o link." }, { status: 400 });
  return NextResponse.json({ csv: await r.text() });
}

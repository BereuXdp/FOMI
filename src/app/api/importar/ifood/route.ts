import { NextResponse } from "next/server";
import { donoAtual, erro } from "@/lib/servidor";
import { codigoLojaIfood, lerCatalogoIfood } from "@/lib/ifood-cardapio";

/**
 * { link } → lê o cardápio público da loja no iFood (o mesmo que o site deles mostra).
 * shortcut: usa o endereço interno do site do iFood, sem contrato; se eles mudarem, a importação para de funcionar.
 */
export async function POST(req: Request) {
  if (!(await donoAtual())) return erro("Entre de novo.", 401);
  const { link } = await req.json().catch(() => ({}));
  const codigo = typeof link === "string" ? codigoLojaIfood(link) : null;
  if (!codigo) return erro("Cole o link da loja no iFood, aquele que termina com um código como 1a2b3c4d-....");
  const r = await fetch(`https://marketplace.ifood.com.br/v1/merchants/${codigo}/catalog`, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (compatible; Fomi/1.0)", platform: "Desktop" },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  }).catch(() => null);
  if (!r) return erro("O iFood não respondeu. Tente de novo em instantes.", 502);
  if (r.status === 404) return erro("Não achei essa loja no iFood. Confira o link.", 404);
  if (!r.ok) return erro("O iFood não deixou ler esse cardápio agora. Tente de novo mais tarde ou use a planilha.", 502);
  const linhas = lerCatalogoIfood(await r.json().catch(() => null));
  if (!linhas.length) return erro("Abri a loja, mas não encontrei pratos no cardápio dela.", 422);
  return NextResponse.json({ linhas });
}

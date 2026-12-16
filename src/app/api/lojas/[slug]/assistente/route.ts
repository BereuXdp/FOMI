import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { erro, lojaPublica, type LinhaLoja } from "@/lib/servidor";
import { type FalaIa, perguntarIa } from "@/lib/ia";

// shortcut: limite em memória (some quando o servidor reinicia e não vale entre vários servidores); com mais de um servidor, passar para o banco.
const usos = new Map<string, number[]>();
const LIMITE = 30; // mensagens por pessoa a cada 10 minutos
function passouDoLimite(chave: string) {
  const agora = Date.now();
  const recentes = (usos.get(chave) ?? []).filter((t) => agora - t < 10 * 60_000);
  recentes.push(agora);
  usos.set(chave, recentes);
  if (usos.size > 5000) usos.clear();
  return recentes.length > LIMITE;
}

/** { conversa: [{ de, texto }] } → resposta da IA sobre o cardápio. 503 = use o assistente simples. */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await req.json().catch(() => ({}));
  const conversa: FalaIa[] = (Array.isArray(b.conversa) ? b.conversa : [])
    .filter((m: FalaIa) => (m?.de === "eu" || m?.de === "loja") && typeof m.texto === "string" && m.texto.trim())
    .slice(-10)
    .map((m: FalaIa) => ({ de: m.de, texto: m.texto.slice(0, 500) }));
  if (!conversa.length || conversa.at(-1)!.de !== "eu") return erro("Mande uma pergunta.");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?";
  if (passouDoLimite(`${ip}:${slug}`)) return erro("Muitas perguntas seguidas. Espere uns minutos.", 429);

  const [l] = await q<LinhaLoja>("select * from lojas where slug = $1", [slug]);
  if (!l) return erro("Cardápio não encontrado.", 404);
  const d = lojaPublica(l.dados);
  if (d.loja.recursos.assistente === false) return erro("O assistente está desligado nesta loja.", 403);
  const r = await perguntarIa(d, conversa);
  if (!r) return erro("A IA não respondeu.", 503);
  return NextResponse.json(r);
}

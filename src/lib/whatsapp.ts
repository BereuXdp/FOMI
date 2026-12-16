import "server-only";
import { createHash, randomInt } from "node:crypto";
import { q } from "./db";

/** Só dígitos com DDI. 10 ou 11 dígitos = número do Brasil sem o 55. null = inválido. */
export function numeroWhats(v: unknown) {
  const d = typeof v === "string" ? v.replace(/\D/g, "") : "";
  const n = d.length === 10 || d.length === 11 ? `55${d}` : d;
  return /^\d{12,15}$/.test(n) ? n : null;
}

/** Manda texto pela Evolution API (EVOLUTION_URL, EVOLUTION_INSTANCIA, EVOLUTION_TOKEN). */
export async function enviarWhats(numero: string, texto: string) {
  const { EVOLUTION_URL: url, EVOLUTION_INSTANCIA: inst, EVOLUTION_TOKEN: token } = process.env;
  if (process.env.FOMI_CODIGO_TESTE) return; // testes locais: não manda nada
  if (!url || !inst || !token) throw new Error("O envio pelo WhatsApp não está configurado.");
  const r = await fetch(`${url.replace(/\/$/, "")}/message/sendText/${encodeURIComponent(inst)}`, {
    method: "POST",
    headers: { apikey: token, "Content-Type": "application/json" },
    body: JSON.stringify({ number: numero, text: texto }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!r) throw new Error("Não consegui falar com o WhatsApp agora. Tente de novo em instantes.");
  if (!r.ok) {
    const corpo = await r.text().catch(() => "");
    if (corpo.includes('"exists":false')) throw new Error("Esse número não tem WhatsApp. Confira o DDD.");
    throw new Error("Não consegui enviar o código pelo WhatsApp. Tente de novo em instantes.");
  }
}

const hash = (usuarioId: number, codigo: string) => createHash("sha256").update(`${usuarioId}:${codigo}`).digest("hex");

/**
 * Gera e manda um código de 6 dígitos. Um envio por minuto e 5 por hora por conta.
 * Devolve a mensagem de erro, ou null quando enviou.
 */
export async function mandarCodigo(usuarioId: number, numero: string): Promise<string | null> {
  const [c] = await q<{ espera: number; envios: number; janela_velha: boolean }>(
    `select extract(epoch from (enviado_em + interval '60 seconds' - now()))::int as espera, envios,
            janela < now() - interval '1 hour' as janela_velha from codigos where usuario_id = $1`,
    [usuarioId],
  );
  if (c && c.espera > 0) return `Espere ${c.espera} segundos para pedir outro código.`;
  if (c && !c.janela_velha && c.envios >= 5) return "Muitos códigos pedidos. Tente de novo daqui a uma hora.";
  const codigo = process.env.FOMI_CODIGO_TESTE || String(randomInt(0, 1_000_000)).padStart(6, "0");
  try {
    await enviarWhats(numero, `Seu código do Fomi é *${codigo}*.\n\nEle vale por 10 minutos. Se não foi você que pediu, ignore esta mensagem.`);
  } catch (e) {
    return (e as Error).message;
  }
  await q(
    `insert into codigos (usuario_id, hash, expira) values ($1, $2, now() + interval '10 minutes')
     on conflict (usuario_id) do update set hash = excluded.hash, expira = excluded.expira, tentativas = 0, enviado_em = now(),
       envios = case when codigos.janela < now() - interval '1 hour' then 1 else codigos.envios + 1 end,
       janela = case when codigos.janela < now() - interval '1 hour' then now() else codigos.janela end`,
    [usuarioId, hash(usuarioId, codigo)],
  );
  return null;
}

/** Confere o código (5 tentativas). Certo = WhatsApp confirmado. Devolve a mensagem de erro ou null. */
export async function conferirCodigo(usuarioId: number, codigo: string): Promise<string | null> {
  const [c] = await q<{ hash: string; vencido: boolean; tentativas: number }>(
    "update codigos set tentativas = tentativas + 1 where usuario_id = $1 returning hash, expira < now() as vencido, tentativas",
    [usuarioId],
  );
  if (!c) return "Peça um código primeiro.";
  if (c.tentativas > 5) return "Muitas tentativas. Peça um código novo.";
  if (c.vencido) return "Esse código venceu. Peça um novo.";
  if (c.hash !== hash(usuarioId, codigo.replace(/\D/g, ""))) return "Código errado. Confira a mensagem no WhatsApp.";
  await q("update usuarios set whatsapp_ok = true where id = $1", [usuarioId]);
  await q("delete from codigos where usuario_id = $1", [usuarioId]);
  return null;
}

/**
 * Envia um evento para o webhook que a loja cadastrou (PDV, ERP, Zapier/Make/n8n...).
 * Só aceita https e recusa endereços da rede interna, para o servidor não virar ponte para dentro.
 */
const PRIVADO = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?|\[?fc|\[?fd)/i;

export type RespostaWebhook = { ok: boolean; status?: number; erro?: string; http: number };

export async function enviarWebhook(url: unknown, evento: unknown, dados: unknown): Promise<RespostaWebhook> {
  let destino: URL;
  try { destino = new URL(String(url)); } catch { return { ok: false, erro: "Endereço inválido.", http: 400 }; }
  if (destino.protocol !== "https:") return { ok: false, erro: "Use um endereço https://.", http: 400 };
  if (PRIVADO.test(destino.hostname) || destino.hostname.endsWith(".local") || destino.hostname.endsWith(".internal"))
    return { ok: false, erro: "Endereço de rede interna não é permitido.", http: 400 };

  try {
    const r = await fetch(destino, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "cardapio-digital-webhook/1.0", "X-Evento": String(evento) },
      body: JSON.stringify({ evento, enviadoEm: new Date().toISOString(), dados }),
      signal: AbortSignal.timeout(6000),
      redirect: "manual",
    });
    return { ok: r.ok, status: r.status, http: r.ok ? 200 : 502 };
  } catch {
    return { ok: false, erro: "O endereço não respondeu em 6 segundos.", http: 504 };
  }
}

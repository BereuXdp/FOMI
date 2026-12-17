import { NextResponse } from "next/server";
import { donoAtual, erro, ehTeste, erroTeste } from "@/lib/servidor";

/**
 * Ponte com a API oficial do iFood (Merchant API).
 * Referência: https://developer.ifood.com.br/pt-BR/docs/references
 *
 * - Token: POST /authentication/v1.0/oauth/token (form: grantType, clientId, clientSecret) → { accessToken, expiresIn }
 * - Status: GET /merchant/v1.0/merchants/{id}/status
 * - Fechar: POST /merchant/v1.0/merchants/{id}/interruptions { description, start, end }
 * - Abrir:  DELETE /merchant/v1.0/merchants/{id}/interruptions/{interruptionId}
 * - Cardápio: GET /catalog/v2.0/merchants/{id}/catalogs → .../catalogs/{catalogId}/categories → .../categories/{categoryId}/items
 *
 * As credenciais vêm do navegador só no protótipo. No produto real ficam guardadas
 * criptografadas no servidor e nunca voltam para a tela.
 */

const BASE = "https://merchant-api.ifood.com.br";

type Credenciais = { clientId: string; clientSecret: string; merchantId: string };
type Pedido = Credenciais & { acao: "testar" | "status" | "fechar" | "abrir" | "cardapio"; interrupcaoId?: string; motivo?: string; horas?: number };

const tokens = new Map<string, { token: string; expira: number }>();

class ErroIfood extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

async function token(c: Credenciais) {
  const guardado = tokens.get(c.clientId);
  if (guardado && guardado.expira > Date.now() + 60_000) return guardado.token;
  const r = await fetch(`${BASE}/authentication/v1.0/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grantType: "client_credentials", clientId: c.clientId, clientSecret: c.clientSecret }),
    cache: "no-store",
  });
  if (r.status === 400 || r.status === 401) throw new ErroIfood(401, "O iFood não aceitou o Client ID ou o Client Secret. Confira se copiou certo do Portal do Desenvolvedor.");
  if (!r.ok) throw new ErroIfood(r.status, `O iFood recusou o login (erro ${r.status}).`);
  const d = await r.json();
  tokens.set(c.clientId, { token: d.accessToken, expira: Date.now() + (d.expiresIn ?? 21600) * 1000 });
  return d.accessToken as string;
}

async function chamar(c: Credenciais, caminho: string, init: RequestInit = {}) {
  const r = await fetch(`${BASE}${caminho}`, {
    ...init,
    headers: { Authorization: `Bearer ${await token(c)}`, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (r.status === 403) throw new ErroIfood(403, "Sua conta de desenvolvedor não tem acesso a essa loja. A loja precisa autorizar o aplicativo no Portal do Parceiro.");
  if (r.status === 404) throw new ErroIfood(404, "Loja não encontrada. Confira o Merchant ID.");
  if (!r.ok) throw new ErroIfood(r.status, `Erro ${r.status} do iFood em ${caminho.split("/").slice(0, 4).join("/")}.`);
  return r.status === 204 ? null : r.json().catch(() => null);
}

const lista = <T,>(d: unknown): T[] => (Array.isArray(d) ? d : Array.isArray((d as { data?: T[] })?.data) ? (d as { data: T[] }).data : []);

export async function POST(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  let p: Pedido;
  try { p = await req.json(); } catch { return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 }); }
  if (!p.clientId || !p.clientSecret || !p.merchantId)
    return NextResponse.json({ erro: "Preencha Client ID, Client Secret e Merchant ID." }, { status: 400 });
  const m = encodeURIComponent(p.merchantId);

  try {
    switch (p.acao) {
      case "testar": {
        const loja = await chamar(p, `/merchant/v1.0/merchants/${m}`);
        return NextResponse.json({ ok: true, nome: loja?.name ?? loja?.corporateName ?? "Loja conectada" });
      }
      case "status": {
        const s = lista<{ operation: string; available: boolean; state: string; message?: { title?: string } }>(await chamar(p, `/merchant/v1.0/merchants/${m}/status`));
        const delivery = s.find((x) => x.operation?.toUpperCase() === "DELIVERY") ?? s[0];
        const interrupcoes = lista<{ id: string; end: string }>(await chamar(p, `/merchant/v1.0/merchants/${m}/interruptions`));
        const ativa = interrupcoes.find((i) => new Date(i.end).getTime() > Date.now());
        return NextResponse.json({ aberta: !!delivery?.available, estado: delivery?.state ?? "DESCONHECIDO", mensagem: delivery?.message?.title, interrupcaoId: ativa?.id });
      }
      case "fechar": {
        const agora = new Date();
        const fim = new Date(agora.getTime() + (p.horas ?? 12) * 3600_000);
        const i = await chamar(p, `/merchant/v1.0/merchants/${m}/interruptions`, {
          method: "POST",
          body: JSON.stringify({ description: p.motivo || "Loja fechada pelo cardápio digital", start: agora.toISOString(), end: fim.toISOString() }),
        });
        return NextResponse.json({ ok: true, interrupcaoId: i?.id, ate: fim.toISOString() });
      }
      case "abrir": {
        // Remove a interrupção que fechou a loja (ou todas as que ainda valem)
        const ids = p.interrupcaoId
          ? [p.interrupcaoId]
          : lista<{ id: string; end: string }>(await chamar(p, `/merchant/v1.0/merchants/${m}/interruptions`)).filter((i) => new Date(i.end).getTime() > Date.now()).map((i) => i.id);
        for (const id of ids) await chamar(p, `/merchant/v1.0/merchants/${m}/interruptions/${encodeURIComponent(id)}`, { method: "DELETE" });
        return NextResponse.json({ ok: true, removidas: ids.length });
      }
      case "cardapio":
        return NextResponse.json(await cardapio(p, m));
    }
    return NextResponse.json({ erro: "Ação desconhecida." }, { status: 400 });
  } catch (e) {
    const status = e instanceof ErroIfood ? e.status : 502;
    return NextResponse.json({ erro: e instanceof Error ? e.message : "Falha ao falar com o iFood." }, { status: status >= 400 && status < 600 ? status : 502 });
  }
}

type ItensCategoria = {
  items?: { id: string; status: string; price?: { value: number; originalValue?: number }; productId: string; index?: number }[];
  products?: { id: string; name: string; description?: string; imagePath?: string; serving?: string; dietaryRestrictions?: string[]; optionGroups?: { id: string }[] }[];
  optionGroups?: { id: string; name: string; status: string; optionIds?: string[]; min?: number; max?: number }[];
  options?: { id: string; status: string; productId: string; price?: { value: number } }[];
};

async function cardapio(c: Credenciais, m: string) {
  const catalogos = lista<{ catalogId: string; context?: string[]; status?: string }>(await chamar(c, `/catalog/v2.0/merchants/${m}/catalogs`));
  const catalogo = catalogos.find((x) => x.context?.includes("DEFAULT")) ?? catalogos[0];
  if (!catalogo) return { categorias: [] };
  const cats = lista<{ id: string; name: string; status?: string; index?: number }>(
    await chamar(c, `/catalog/v2.0/merchants/${m}/catalogs/${encodeURIComponent(catalogo.catalogId)}/categories`),
  ).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

  const categorias = [];
  for (const cat of cats) {
    const d = (await chamar(c, `/catalog/v2.0/merchants/${m}/categories/${encodeURIComponent(cat.id)}/items`)) as ItensCategoria;
    const prod = new Map((d.products ?? []).map((x) => [x.id, x]));
    const opcoes = new Map((d.options ?? []).map((x) => [x.id, x]));
    const grupos = new Map((d.optionGroups ?? []).map((x) => [x.id, x]));
    categorias.push({
      nome: cat.name,
      itens: (d.items ?? [])
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
        .map((it) => {
          const p = prod.get(it.productId);
          return {
            id: it.id,
            nome: p?.name ?? "Sem nome",
            descricao: p?.description ?? "",
            preco: it.price?.value ?? 0,
            precoAntigo: it.price?.originalValue && it.price.originalValue > (it.price?.value ?? 0) ? it.price.originalValue : undefined,
            // As fotos do iFood vêm como caminho; este é o endereço público usado pelas imagens do catálogo.
            foto: p?.imagePath ? `https://static-images.ifood.com.br/image/upload/t_medium/pratos/${p.imagePath}` : undefined,
            disponivel: it.status === "AVAILABLE",
            serve: Number(p?.serving?.match(/\d+/)?.[0] ?? 1),
            vegano: !!p?.dietaryRestrictions?.some((r) => /VEGAN|VEGETARIAN/.test(r)),
            grupos: (p?.optionGroups ?? []).map((g) => grupos.get(g.id)).filter(Boolean).map((g) => ({
              nome: g!.name,
              min: g!.min ?? 0,
              max: g!.max ?? Math.max(1, g!.optionIds?.length ?? 1),
              opcoes: (g!.optionIds ?? []).map((id) => opcoes.get(id)).filter(Boolean).map((o) => ({
                nome: prod.get(o!.productId)?.name ?? "Opção",
                preco: o!.price?.value ?? 0,
              })),
            })),
          };
        }),
    });
  }
  return { categorias };
}

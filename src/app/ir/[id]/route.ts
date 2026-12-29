import { NextResponse } from "next/server";
import { ONDE, type Anuncio } from "@/lib/anuncios";
import { q } from "@/lib/db";
import { usuarioAtual } from "@/lib/servidor";

const ROBO = /bot|crawl|spider|preview|facebookexternalhit|whatsapp/i;

/** Conta o clique numa propaganda e manda para o link dela. Só vai para links cadastrados no Admin. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = new URL(req.url).searchParams;
  const [a] = await q<{ id: string; dados: Omit<Anuncio, "id"> }>("select id, dados from anuncios where id = $1", [id]);
  if (!a) return NextResponse.redirect(new URL("/", req.url));
  const de = p.get("de") ?? "";
  const onde = Object.hasOwn(ONDE, de) ? de : "banner";
  const slug = (p.get("loja") ?? "").slice(0, 80);

  try {
    const [l] = await q<{ id: number; usuario_id: number }>("select id, usuario_id from lojas where slug = $1", [slug]);
    // o dono conferindo o próprio cardápio não conta; no painel, é o clique dele que interessa
    const doDono = onde !== "painel" && (await usuarioAtual())?.id === l?.usuario_id;
    if (l && !doDono && !ROBO.test(req.headers.get("user-agent") ?? "")) {
      await q(
        `insert into cliques_anuncio (dia, anuncio, onde, loja_id) values ((now() at time zone 'America/Sao_Paulo')::date, $1, $2, $3)
         on conflict (dia, anuncio, onde, loja_id) do update set n = cliques_anuncio.n + 1`,
        [a.id, onde, l.id],
      );
    }
  } catch (e) {
    console.error("clique em anúncio não contou", e); // a pessoa vai para o site mesmo assim
  }

  const destino = new URL(a.dados.link);
  destino.searchParams.set("utm_source", "fomi");
  destino.searchParams.set("utm_medium", onde);
  destino.searchParams.set("utm_campaign", "cardapio-digital");
  if (slug) destino.searchParams.set("utm_content", slug);
  return NextResponse.redirect(destino, { status: 302, headers: { "Cache-Control": "no-store" } });
}

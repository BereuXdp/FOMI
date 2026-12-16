import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { LOJA_DEMO } from "@/lib/demo";
import { erro, garantirDemo, lojaPublica, type LinhaLoja } from "@/lib/servidor";

/** Cardápio público da loja. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === LOJA_DEMO.slug) await garantirDemo();
  const [l] = await q<LinhaLoja>("select * from lojas where slug = $1", [slug]);
  if (!l) return erro("Cardápio não encontrado.", 404);
  return NextResponse.json(lojaPublica(l.dados));
}

import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { LOJA_DEMO } from "@/lib/demo";
import { donoAtual, erro, ehTeste, erroTeste } from "@/lib/servidor";

const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

/** Troca o final do link do cardápio: { slug }. O link antigo deixa de funcionar. */
export async function PATCH(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  const { slug } = await req.json().catch(() => ({}));
  if (typeof slug !== "string" || !SLUG.test(slug) || slug.includes("--"))
    return erro("Use de 3 a 40 letras minúsculas, números e hífen (sem acento, sem espaço, sem hífen no começo ou no fim).");
  if (slug === dono.loja.slug) return NextResponse.json({ slug });
  if (slug === LOJA_DEMO.slug) return erro("Esse link já está em uso. Tente outro.", 409);
  try {
    await q("update lojas set slug = $1, dados = jsonb_set(dados, '{loja,slug}', to_jsonb($1::text)) where id = $2", [slug, dono.loja.id]);
  } catch {
    return erro("Esse link já está em uso. Tente outro.", 409);
  }
  return NextResponse.json({ slug });
}

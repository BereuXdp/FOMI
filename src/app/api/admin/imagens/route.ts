import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { ehAdmin, erro, idForte, usuarioAtual } from "@/lib/servidor";

/** Imagem de propaganda: não pertence a nenhum cardápio. */
export async function POST(req: Request) {
  const u = await usuarioAtual();
  if (!u || !ehAdmin(u)) return erro("Só para administradores.", 403);
  const tipo = req.headers.get("content-type") ?? "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(tipo)) return erro("Envie uma imagem JPG, PNG ou WebP.");
  const dados = Buffer.from(await req.arrayBuffer());
  if (!dados.length || dados.length > 3 * 1024 * 1024) return erro("O arquivo precisa ter até 3 MB.", 413);
  const id = idForte();
  await q("insert into imagens (id, loja_id, tipo, dados) values ($1, null, $2, $3)", [id, tipo, dados]);
  return NextResponse.json({ url: `/api/imagens/${id}` });
}

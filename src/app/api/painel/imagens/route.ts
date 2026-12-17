import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { donoAtual, erro, idForte, ehTeste, erroTeste } from "@/lib/servidor";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const MAX = 3 * 1024 * 1024;

/**
 * Guarda uma imagem da loja (foto de prato, logo, capa) e devolve o endereço dela.
 * shortcut: imagem trocada ou apagada continua guardada; limpar as que nenhum produto usa quando o espaço pesar.
 */
export async function POST(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  const tipo = req.headers.get("content-type") ?? "";
  if (!TIPOS.includes(tipo)) return erro("Envie uma imagem JPG, PNG ou WebP.");
  const dados = Buffer.from(await req.arrayBuffer());
  if (!dados.length || dados.length > MAX) return erro("A imagem precisa ter até 3 MB.", 413);
  const id = idForte();
  await q("insert into imagens (id, loja_id, tipo, dados) values ($1, $2, $3, $4)", [id, dono.loja.id, tipo, dados]);
  return NextResponse.json({ url: `/api/imagens/${id}` });
}

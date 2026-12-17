import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { MAX_CARDAPIOS, donoAtual, erro, novaLoja, trocarLojaAtiva, ehTeste, erroTeste } from "@/lib/servidor";

type Item = { id: number; slug: string; nome: string; estilo: string; produtos: number };

async function lista(usuarioId: number) {
  return q<Item>(
    "select id, slug, dados->'loja'->>'nome' as nome, coalesce(dados->'loja'->>'estilo', 'delivery') as estilo, jsonb_array_length(dados->'produtos')::int as produtos from lojas where usuario_id = $1 order by id",
    [usuarioId],
  );
}

/** Cardápios da conta (filiais, eventos…) e qual está aberto. */
export async function GET() {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  return NextResponse.json({ lojas: await lista(dono.usuario.id), ativa: dono.loja.id, max: MAX_CARDAPIOS });
}

/** { nome, copiar } → cria outro cardápio (copiar = começa com o cardápio aberto agora) e já abre ele. */
export async function POST(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  const b = await req.json().catch(() => ({}));
  const nome = typeof b.nome === "string" ? b.nome.trim().slice(0, 60) : "";
  if (nome.length < 2) return erro("Dê um nome para o cardápio.");
  if ((await lista(dono.usuario.id)).length >= MAX_CARDAPIOS) return erro(`O limite é de ${MAX_CARDAPIOS} cardápios por conta.`);
  const id = await novaLoja(dono.usuario.id, nome, b.copiar === true ? dono.loja.dados : undefined);
  await trocarLojaAtiva(id);
  return NextResponse.json({ id });
}

/** { id } → abre outro cardápio da conta nesta sessão. */
export async function PATCH(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  const { id } = await req.json().catch(() => ({}));
  const [l] = await q("select id from lojas where id = $1 and usuario_id = $2", [Number(id) || 0, dono.usuario.id]);
  if (!l) return erro("Cardápio não encontrado.", 404);
  await trocarLojaAtiva(Number(id));
  return NextResponse.json({ ok: true });
}

/** { id } → apaga um cardápio (com pedidos, acessos e fotos). O último não pode. */
export async function DELETE(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  const { id } = await req.json().catch(() => ({}));
  const todas = await lista(dono.usuario.id);
  if (!todas.some((x) => x.id === Number(id))) return erro("Cardápio não encontrado.", 404);
  if (todas.length <= 1) return erro("Este é o seu único cardápio.");
  const outra = todas.find((x) => x.id !== Number(id));
  // um cardápio copiado usa as mesmas fotos: elas passam para outro cardápio da conta em vez de sumir
  if (outra) await q("update imagens set loja_id = $1 where loja_id = $2 and exists (select 1 from lojas where id = $2 and usuario_id = $3)", [outra.id, Number(id) || 0, dono.usuario.id]);
  const [l] = await q("delete from lojas where id = $1 and usuario_id = $2 and slug <> 'brasa-e-pao' returning id", [Number(id) || 0, dono.usuario.id]);
  if (!l) return erro("Cardápio não encontrado.", 404);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { validarAnuncio, type Anuncio, type Onde } from "@/lib/anuncios";
import { q } from "@/lib/db";
import { ehAdmin, erro, idForte, usuarioAtual } from "@/lib/servidor";

export type AnuncioAdmin = Anuncio & { cliques: Partial<Record<Onde, number>> };

async function negado() {
  const u = await usuarioAtual();
  return u && ehAdmin(u) ? null : erro("Só para administradores.", 403);
}

/** Todas as propagandas, com os cliques dos últimos 30 dias. */
export async function GET() {
  const n = await negado();
  if (n) return n;
  const linhas = await q<{ id: string; dados: Omit<Anuncio, "id"> }>("select id, dados from anuncios order by criado_em");
  const cliques = await q<{ anuncio: string; onde: Onde; n: number }>(
    `select anuncio, onde, sum(n)::int as n from cliques_anuncio
     where dia > (now() at time zone 'America/Sao_Paulo')::date - 30 group by anuncio, onde`,
  );
  return NextResponse.json(linhas.map((l) => ({
    ...l.dados, id: l.id, cliques: Object.fromEntries(cliques.filter((c) => c.anuncio === l.id).map((c) => [c.onde, c.n])),
  })));
}

/** Cria (sem id) ou salva uma propaganda. */
export async function PUT(req: Request) {
  const n = await negado();
  if (n) return n;
  const b = await req.json().catch(() => null);
  const a = validarAnuncio(b ?? {});
  if (typeof a === "string") return erro(a);
  if (b.id) {
    const [l] = await q("update anuncios set dados = $1 where id = $2 returning id", [a, String(b.id)]);
    if (!l) return erro("Essa propaganda não existe mais.", 404);
  } else {
    await q("insert into anuncios (id, dados) values ($1, $2)", [idForte(), a]);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const n = await negado();
  if (n) return n;
  const { id } = await req.json().catch(() => ({}));
  await q("delete from anuncios where id = $1", [String(id)]);
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import type { Anuncio } from "@/lib/anuncios";
import { q } from "@/lib/db";

/** Propagandas no ar agora. ?onde=painel para o painel do dono; sem isso, as do cardápio. */
export async function GET(req: Request) {
  const campo = new URL(req.url).searchParams.get("onde") === "painel" ? "noPainel" : "noCardapio";
  const linhas = await q<{ id: string; dados: Omit<Anuncio, "id"> }>(
    `select id, dados from anuncios
     where dados->>'ativo' = 'true' and dados->>$1 = 'true'
       and (dados->>'ate' = '' or dados->>'ate' >= to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'))
     order by criado_em`,
    [campo],
  );
  return NextResponse.json(linhas.map((l) => ({ ...l.dados, id: l.id })));
}

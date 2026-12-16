import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { donoAtual, erro } from "@/lib/servidor";

type DiaAcessos = { dia: string; aberturas: number; pessoas: number; mesa: number };

/** Quantas vezes e quantas pessoas abriram o cardápio, por dia, nos últimos 30 dias (horário de Brasília). */
export async function GET() {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  const dias = await q<DiaAcessos>(
    `select to_char(d.dia, 'YYYY-MM-DD') as dia,
            coalesce(sum(a.n), 0)::int as aberturas,
            count(a.visitante)::int as pessoas,
            count(a.visitante) filter (where a.mesa)::int as mesa
     from generate_series((now() at time zone 'America/Sao_Paulo')::date - 29, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') as d(dia)
     left join acessos a on a.loja_id = $1 and a.dia = d.dia
     group by d.dia order by d.dia`,
    [dono.loja.id],
  );
  const [t] = await q<{ pessoas: number }>(
    "select count(distinct visitante)::int as pessoas from acessos where loja_id = $1 and dia > (now() at time zone 'America/Sao_Paulo')::date - 30",
    [dono.loja.id],
  );
  return NextResponse.json({ dias, pessoas30: t.pessoas });
}

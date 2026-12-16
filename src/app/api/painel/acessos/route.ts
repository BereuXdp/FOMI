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
  const horas = await q<{ hora: number; n: number }>(
    `select h.hora, coalesce(sum(a.n), 0)::int as n from generate_series(0, 23) as h(hora)
     left join acessos_hora a on a.loja_id = $1 and a.hora = h.hora and a.dia > (now() at time zone 'America/Sao_Paulo')::date - 30
     group by h.hora order by h.hora`,
    [dono.loja.id],
  );
  // semana atual x anterior para cada prato: mostra o que está subindo
  const pratos = await q<{ id: string; vistas: number; semana: number; antes: number }>(
    `select produto_id as id, sum(n)::int as vistas,
            coalesce(sum(n) filter (where dia > (now() at time zone 'America/Sao_Paulo')::date - 7), 0)::int as semana,
            coalesce(sum(n) filter (where dia <= (now() at time zone 'America/Sao_Paulo')::date - 7 and dia > (now() at time zone 'America/Sao_Paulo')::date - 14), 0)::int as antes
     from vistas where loja_id = $1 and dia > (now() at time zone 'America/Sao_Paulo')::date - 30
     group by produto_id order by vistas desc limit 50`,
    [dono.loja.id],
  );
  return NextResponse.json({ dias, pessoas30: t.pessoas, horas, pratos });
}

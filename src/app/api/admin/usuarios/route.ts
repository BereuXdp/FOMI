import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { EMAIL_TESTE, ehAdmin, erro, usuarioAtual } from "@/lib/servidor";

export type ContaAdmin = {
  id: number; email: string; nome: string; whatsapp: string; whatsapp_ok: boolean;
  criado_em: string; ultimo_login: string | null; pro_ate: string | null;
  cardapios: { slug: string; nome: string }[]; pessoas30: number;
};

async function soAdmin() {
  const u = await usuarioAtual();
  return u && ehAdmin(u) ? u : null;
}

const csv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

/** Todas as contas (menos a de teste). Com ?csv=1, a planilha de leads. */
export async function GET(req: Request) {
  if (!(await soAdmin())) return erro("Só para administradores.", 403);
  const contas = await q<ContaAdmin>(
    `select u.id, u.email, u.nome, u.whatsapp, u.whatsapp_ok, u.criado_em, u.pro_ate,
       (select max(s.criado_em) from sessoes s where s.usuario_id = u.id) as ultimo_login,
       coalesce((select json_agg(json_build_object('slug', l.slug, 'nome', l.dados->'loja'->>'nome') order by l.id) from lojas l where l.usuario_id = u.id), '[]') as cardapios,
       (select count(distinct (a.loja_id, a.visitante))::int from acessos a join lojas l on l.id = a.loja_id
         where l.usuario_id = u.id and a.dia > (now() at time zone 'America/Sao_Paulo')::date - 30) as pessoas30
     from usuarios u where u.email <> $1 order by u.id desc limit 5000`,
    [EMAIL_TESTE],
  );
  if (new URL(req.url).searchParams.get("csv")) {
    const linhas = [
      ["Nome", "E-mail", "WhatsApp", "WhatsApp confirmado", "Criada em", "Último acesso", "Cardápios", "Pessoas em 30 dias", "Pro até"].map(csv).join(";"),
      ...contas.map((c) =>
        [c.nome, c.email, c.whatsapp, c.whatsapp_ok ? "sim" : "não", c.criado_em, c.ultimo_login, c.cardapios.map((x) => x.nome).join(", "), c.pessoas30, c.pro_ate].map(csv).join(";"),
      ),
    ];
    return new NextResponse("\uFEFF" + linhas.join("\r\n"), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="contas-fomi.csv"' },
    });
  }
  return NextResponse.json(contas);
}

/**
 * { id, proDias } dá dias de Pro (somando ao que já tem); { id, proDias: 0 } tira o Pro;
 * { id, whatsappOk } confirma ou desconfirma o WhatsApp na mão.
 */
export async function PATCH(req: Request) {
  if (!(await soAdmin())) return erro("Só para administradores.", 403);
  const b = await req.json().catch(() => ({}));
  const id = Number(b.id) || 0;
  if (typeof b.whatsappOk === "boolean") {
    await q("update usuarios set whatsapp_ok = $1 where id = $2", [b.whatsappOk, id]);
  }
  if (b.proDias !== undefined) {
    const dias = Number(b.proDias);
    if (!Number.isInteger(dias) || dias < 0 || dias > 3650) return erro("Dias inválidos.");
    const [u] = await q<{ pro_ate: Date | null }>(
      `update usuarios set pro_ate = case when $1 = 0 then null else greatest(coalesce(pro_ate, now()), now()) + make_interval(days => $1) end
       where id = $2 returning pro_ate`,
      [dias, id],
    );
    if (!u) return erro("Conta não encontrada.", 404);
    // o plano é lido de cada cardápio: grava em todos os da conta
    await q(
      u.pro_ate
        ? "update lojas set dados = jsonb_set(dados, '{assinatura,proAte}', to_jsonb($1::bigint)) where usuario_id = $2"
        : "update lojas set dados = dados #- '{assinatura,proAte}' where usuario_id = $2 and $1::bigint is null",
      [u.pro_ate ? u.pro_ate.getTime() : null, id],
    );
  }
  return NextResponse.json({ ok: true });
}

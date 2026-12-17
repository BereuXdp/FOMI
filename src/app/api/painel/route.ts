import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { comPlano, comPosicoes, donoAtual, erro, logsDa, posicoesDa, type Doc, ehTeste, erroTeste } from "@/lib/servidor";
import type { Pedido } from "@/lib/tipos";

// shortcut: o painel recebe os últimos 500 pedidos; com mais movimento, paginar o histórico do dashboard.
async function pedidosDa(lojaId: number) {
  const rows = await q<{ dados: Pedido }>("select dados from pedidos where loja_id = $1 order by criado_em desc limit 500", [lojaId]);
  return rows.map((r) => r.dados);
}

/** Tudo que o painel mostra. Com ?so=vivo, só o que muda sozinho (pedidos, GPS, registros). */
export async function GET(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  const { id, dados } = dono.loja;
  const [pedidos, posicoes, logIntegracoes] = await Promise.all([pedidosDa(id), posicoesDa(id), logsDa(id)]);
  if (new URL(req.url).searchParams.get("so") === "vivo") return NextResponse.json({ pedidos, posicoes, logIntegracoes });
  return NextResponse.json({ ...comPlano(dados), entregadores: comPosicoes(dados.entregadores, posicoes), pedidos, logIntegracoes, teste: ehTeste(dono.usuario) });
}

const lista = (v: unknown) => Array.isArray(v);
const objeto = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);

/** Salva cardápio, personalização, entregadores e integrações (o painel manda tudo junto). */
export async function PUT(req: Request) {
  const dono = await donoAtual();
  if (!dono) return erro("Entre de novo.", 401);
  if (ehTeste(dono.usuario)) return erroTeste();
  const bruto = await req.text();
  if (bruto.length > 8_000_000) return erro("Dados grandes demais. Use fotos menores.", 413);
  let b: Doc;
  try { b = JSON.parse(bruto); } catch { return erro("Dados inválidos."); }
  if (!objeto(b?.loja) || !lista(b.categorias) || !lista(b.produtos) || !lista(b.entregadores) || !objeto(b.integracoes) || !objeto(b.assinatura))
    return erro("Dados inválidos.");
  // outra aba trocou o cardápio aberto: não deixa este salvar por cima do outro
  if (b.loja.slug !== dono.loja.slug) return erro("Você abriu outro cardápio em outra aba. Recarregue esta página.", 409);

  const doc: Doc = {
    // o endereço do cardápio não muda por aqui
    loja: { ...b.loja, slug: dono.loja.slug },
    categorias: b.categorias,
    produtos: b.produtos,
    // a posição do entregador fica na tabela de posições (o GPS do celular escreve lá)
    entregadores: b.entregadores.map(({ posicao: _, ...e }) => e),
    integracoes: b.integracoes,
    // o plano não muda pelo painel: quem vai mudar é a cobrança, quando existir
    assinatura: dono.loja.dados.assinatura,
  };
  await q("update lojas set dados = $1 where id = $2", [doc, dono.loja.id]);
  return NextResponse.json({ ok: true });
}

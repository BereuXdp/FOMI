"use client";

import { Info, Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnunciosPainel } from "@/components/Anuncio";
import { SeloPro, usePlano } from "@/components/plano";
import { brl } from "@/lib/formato";
import { useAoVivo } from "@/lib/api";
import { useLoja } from "@/lib/store";
import type { Pedido, Produto } from "@/lib/tipos";

type Periodo = "hoje" | "7" | "30";
type Venda = Pick<Pedido, "criadoEm" | "total" | "tipo" | "telefone"> & { itens: { nome: string; qtd: number }[]; grupo: boolean };

const DIA = 864e5;
const inicioDoDia = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** Pedidos de exemplo (não são salvos), para o dashboard não ficar vazio numa loja nova. */
function exemplo(produtos: Produto[]): Venda[] {
  let semente = 7;
  const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
  const pesoHora = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 5, 6, 3, 1, 1, 1, 3, 7, 8, 6, 3, 1];
  const horas = pesoHora.flatMap((p, h) => Array(p).fill(h));
  const telefones = Array.from({ length: 140 }, (_, i) => `119${String(10000000 + i * 7919).slice(0, 8)}`);
  const ativos = produtos.filter((p) => p.disponivel);
  if (!ativos.length) return [];
  const hoje = inicioDoDia(Date.now());
  const vendas: Venda[] = [];
  for (let d = 29; d >= 0; d--) {
    const dia = hoje - d * DIA;
    const fimDeSemana = [0, 5, 6].includes(new Date(dia).getDay());
    const n = Math.round((fimDeSemana ? 22 : 13) + rnd() * 8);
    for (let i = 0; i < n; i++) {
      const hora = horas[Math.floor(rnd() * horas.length)];
      const criadoEm = dia + hora * 36e5 + Math.floor(rnd() * 36e5);
      if (criadoEm > Date.now()) continue;
      const itens = Array.from({ length: rnd() < 0.6 ? 1 : rnd() < 0.85 ? 2 : 3 }, () => {
        const p = ativos[Math.floor(Math.pow(rnd(), 1.8) * ativos.length)];
        return { nome: p.nome, qtd: rnd() < 0.8 ? 1 : 2, preco: p.preco };
      });
      const r = rnd();
      const tipo = r < 0.55 ? "entrega" : r < 0.8 ? "mesa" : "retirada";
      vendas.push({
        criadoEm,
        tipo,
        telefone: telefones[Math.floor(Math.pow(rnd(), 1.6) * telefones.length)],
        itens: itens.map(({ nome, qtd }) => ({ nome, qtd })),
        total: itens.reduce((s, i) => s + i.preco * i.qtd, 0) + (tipo === "entrega" ? 6 : 0),
        grupo: rnd() < 0.18,
      });
    }
  }
  return vendas;
}

export default function Dashboard() {
  const { pedidos, produtos, loja } = useLoja();
  const { pro } = usePlano();
  const [periodo, setPeriodo] = useState<Periodo>("7");

  const reais: Venda[] = useMemo(
    () => pedidos.filter((p) => p.status !== "cancelado").map((p) => ({ ...p, grupo: !!p.grupo, itens: p.itens.map((i) => ({ nome: i.nome, qtd: i.qtd })) })),
    [pedidos],
  );
  const usandoExemplo = reais.length < 5;
  const vendas = useMemo(() => (usandoExemplo ? exemplo(produtos) : reais), [usandoExemplo, reais, produtos]);

  const hoje = inicioDoDia(Date.now());
  const desde = periodo === "hoje" ? hoje : hoje - (Number(periodo) - 1) * DIA;
  const noPeriodo = vendas.filter((v) => v.criadoEm >= desde);
  const deHoje = vendas.filter((v) => v.criadoEm >= hoje);
  const soma = (vs: Venda[]) => vs.reduce((s, v) => s + v.total, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Dashboard</h1>
          <p className="text-suave">Quem está abrindo o seu cardápio{pro ? " e como a loja está vendendo" : ""}.</p>
        </div>
        {pro && (
          <div className="flex rounded-xl bg-white p-1 text-sm font-semibold shadow-sm" role="tablist">
            {([["hoje", "Hoje"], ["7", "7 dias"], ["30", "30 dias"]] as [Periodo, string][]).map(([k, t]) => (
              <button key={k} role="tab" aria-selected={periodo === k} onClick={() => setPeriodo(k)} className={`rounded-lg px-4 py-1.5 ${periodo === k ? "bg-tinta text-white" : ""}`}>{t}</button>
            ))}
          </div>
        )}
      </header>

      <Acessos />

      <AnunciosPainel slug={loja.slug} />

      {pro && usandoExemplo && (
        <p className="flex items-center gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
          <Info className="size-4 shrink-0" /> Dados de exemplo, simulados. Quando a loja tiver pedidos de verdade, os números passam a ser os seus.
        </p>
      )}

      {pro ? (
        <Completo vendas={noPeriodo} periodo={periodo} desde={desde} soma={soma} />
      ) : (
        <>
          <h2 className="flex items-center gap-2 pt-2 text-xl font-extrabold">Vendas <SeloPro /></h2>
          <div className="relative">
            <div aria-hidden className="pointer-events-none select-none blur-[6px]">
              <Completo vendas={vendas.filter((v) => v.criadoEm >= hoje - 6 * DIA)} periodo="7" desde={hoje - 6 * DIA} soma={soma} />
            </div>
            <div className="absolute inset-0 grid place-items-start justify-center pt-24">
              <div className="max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl">
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-tinta text-white"><Lock className="size-5" /></span>
                <p className="mt-3 text-lg font-extrabold">Veja o relatório completo</p>
                <p className="mt-1 text-sm text-suave">Vendas da semana e do mês, o que mais sai, os horários de pico e quem volta a pedir.</p>
                <Link href="/painel/plano" className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-tinta px-5 py-3 text-sm font-bold text-white">
                  <Sparkles className="size-4" /> Liberar com o Pro
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Completo({ vendas, periodo, desde, soma }: { vendas: Venda[]; periodo: Periodo; desde: number; soma: (v: Venda[]) => number }) {
  const total = soma(vendas);
  const porCliente = new Map<string, number>();
  vendas.forEach((v) => v.telefone && porCliente.set(v.telefone, (porCliente.get(v.telefone) ?? 0) + 1));
  const voltam = porCliente.size ? [...porCliente.values()].filter((n) => n > 1).length / porCliente.size : 0;

  // barras do gráfico principal: por hora (hoje) ou por dia
  const barras =
    periodo === "hoje"
      ? Array.from({ length: 24 }, (_, h) => ({
          rotulo: `${h}h`,
          valor: soma(vendas.filter((v) => new Date(v.criadoEm).getHours() === h)),
          dica: `${h}h às ${h + 1}h`,
        })).slice(10)
      : Array.from({ length: Number(periodo) }, (_, i) => {
          const d = desde + i * DIA;
          const data = new Date(d);
          return {
            rotulo: periodo === "7" ? data.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "") : String(data.getDate()),
            valor: soma(vendas.filter((v) => v.criadoEm >= d && v.criadoEm < d + DIA)),
            dica: data.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" }),
          };
        });

  const porHora = Array.from({ length: 24 }, (_, h) => vendas.filter((v) => new Date(v.criadoEm).getHours() === h).length);
  const pico = porHora.indexOf(Math.max(...porHora));

  const contagem = new Map<string, number>();
  vendas.forEach((v) => v.itens.forEach((i) => contagem.set(i.nome, (contagem.get(i.nome) ?? 0) + i.qtd)));
  const top = [...contagem.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const canais = [
    { t: "Delivery", n: vendas.filter((v) => v.tipo === "entrega").length },
    { t: "Mesa", n: vendas.filter((v) => v.tipo === "mesa").length },
    { t: "Retirada", n: vendas.filter((v) => v.tipo === "retirada").length },
    { t: "Pedidos em grupo", n: vendas.filter((v) => v.grupo).length },
  ];

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-linha bg-linha lg:grid-cols-4">
        <Numero rotulo="Vendido" valor={brl(total)} />
        <Numero rotulo="Pedidos" valor={String(vendas.length)} />
        <Numero rotulo="Ticket médio" valor={brl(vendas.length ? total / vendas.length : 0)} />
        <Numero rotulo="Clientes que voltaram" valor={`${Math.round(voltam * 100)}%`} />
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">{periodo === "hoje" ? "Vendas por hora" : "Vendas por dia"}</h2>
        <Barras dados={barras} formato={brl} altura="h-48" />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="font-bold">Horários de pico</h2>
          <p className="text-sm text-suave">{vendas.length ? `O movimento mais forte é das ${pico}h às ${pico + 1}h.` : "Sem pedidos no período."}</p>
          <Barras dados={porHora.map((n, h) => ({ rotulo: h % 3 === 0 ? `${h}h` : "", valor: n, dica: `${h}h às ${h + 1}h` })).slice(9)} formato={(n) => `${n} pedido(s)`} altura="h-32" />
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="font-bold">O que mais sai</h2>
          <ol className="mt-3 space-y-3">
            {top.map(([nome, n]) => (
              <li key={nome}>
                <div className="flex justify-between text-sm"><span className="truncate font-semibold">{nome}</span><span className="tabular-nums text-suave">{n} un.</span></div>
                <div className="mt-1 h-2 rounded-full bg-fundo"><div className="h-2 rounded-full bg-tinta" style={{ width: `${(n / top[0][1]) * 100}%` }} /></div>
              </li>
            ))}
            {!top.length && <li className="text-sm text-suave">Sem pedidos no período.</li>}
          </ol>
        </section>
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">Como pedem</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-4">
          {canais.map((c) => (
            <div key={c.t}>
              <p className="text-2xl font-extrabold tabular-nums">{vendas.length ? Math.round((c.n / vendas.length) * 100) : 0}%</p>
              <p className="text-sm text-suave">{c.t} · {c.n}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

type DiaAcessos = { dia: string; aberturas: number; pessoas: number; mesa: number };

/** Aberturas do cardápio (cada vez que alguém abre) e pessoas (cada celular conta uma vez por dia). */
function Acessos() {
  const { dados, erro } = useAoVivo<{ dias: DiaAcessos[]; pessoas30: number; horas: { hora: number; n: number }[]; pratos: VistaPrato[] }>("/api/painel/acessos", 60_000);
  if (erro) return <p className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">Não consegui carregar os acessos: {erro.message}</p>;
  if (!dados) return <section className="h-64 animate-pulse rounded-3xl bg-white" />;
  const { dias, pessoas30, horas, pratos } = dados;
  const hoje = dias[dias.length - 1];
  const ult7 = dias.slice(-7);
  const ant7 = dias.slice(-14, -7);
  const soma = (ds: DiaAcessos[], k: "aberturas" | "pessoas") => ds.reduce((s, d) => s + d[k], 0);
  const rotulo = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const nada = !soma(dias, "aberturas");
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-extrabold">Acessos ao cardápio</h2>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-linha bg-linha lg:grid-cols-4">
        <Numero rotulo="Pessoas hoje" valor={String(hoje.pessoas)} />
        <Numero rotulo="Pessoas em 7 dias" valor={String(soma(ult7, "pessoas"))} extra={variacao(soma(ult7, "pessoas"), soma(ant7, "pessoas"))} />
        <Numero rotulo="Pessoas em 30 dias" valor={String(pessoas30)} />
        <Numero rotulo="Aberturas em 30 dias" valor={String(soma(dias, "aberturas"))} />
      </div>
      <div className="rounded-3xl bg-white p-5 shadow-sm">
        <p className="font-bold">Pessoas por dia</p>
        <p className="text-sm text-suave">Últimos 30 dias. Cada celular conta uma vez por dia; você mesmo, logado no painel, não conta.</p>
        {nada ? (
          <p className="mt-4 rounded-2xl bg-fundo p-4 text-sm text-suave">Ninguém abriu o cardápio ainda. Copie o link em <Link href="/painel/link" className="font-semibold text-tinta underline">Link e QR code</Link> e mande para os clientes.</p>
        ) : (
          <Barras dados={dias.map((d) => ({ rotulo: d.dia.slice(8), valor: d.pessoas, dica: `${rotulo(d.dia)} · ${d.aberturas} aberturas` }))} formato={(n) => `${n} pessoa${n === 1 ? "" : "s"}`} altura="h-40" />
        )}
      </div>
      {!nada && (
        <div className="grid gap-3 lg:grid-cols-2">
          <PratosMaisVistos pratos={pratos} />
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            <p className="font-bold">Horários de pico</p>
            <p className="text-sm text-suave">{pico(horas)}</p>
            <Barras dados={horas.map((h) => ({ rotulo: h.hora % 6 ? "" : `${h.hora}h`, valor: h.n, dica: `${h.hora}h às ${h.hora + 1}h` }))} formato={(n) => `${n} abertura${n === 1 ? "" : "s"}`} altura="h-40" />
          </div>
        </div>
      )}
    </section>
  );
}

type VistaPrato = { id: string; vistas: number; semana: number; antes: number };

/** "+25% que a semana passada" (null quando não há base para comparar). */
function variacao(agora: number, antes: number) {
  if (!antes) return null;
  const p = Math.round(((agora - antes) / antes) * 100);
  return <span className={p > 0 ? "text-green-700" : p < 0 ? "text-red-600" : "text-suave"}>{p > 0 ? "+" : ""}{p}% que a semana passada</span>;
}

function pico(horas: { hora: number; n: number }[]) {
  const top = [...horas].sort((a, b) => b.n - a.n)[0];
  return top?.n ? `Últimos 30 dias. Mais gente abre o cardápio entre ${top.hora}h e ${top.hora + 1}h: bom horário para postar no Instagram ou no status.` : "Últimos 30 dias.";
}

/** Quais pratos as pessoas abrem, e quais ninguém abriu. */
function PratosMaisVistos({ pratos }: { pratos: VistaPrato[] }) {
  const { produtos } = useLoja();
  const porId = new Map(produtos.map((p) => [p.id, p]));
  const lista = pratos.filter((v) => porId.has(v.id)).slice(0, 8);
  const vistos = new Set(pratos.map((v) => v.id));
  const ninguem = produtos.filter((p) => !vistos.has(p.id));
  const max = Math.max(1, ...lista.map((v) => v.vistas));
  return (
    <div className="rounded-3xl bg-white p-5 shadow-sm">
      <p className="font-bold">Pratos mais vistos</p>
      <p className="text-sm text-suave">Quantas vezes cada prato foi aberto nos últimos 30 dias.</p>
      {!lista.length ? (
        <p className="mt-4 rounded-2xl bg-fundo p-4 text-sm text-suave">Quando os clientes tocarem nos pratos, eles aparecem aqui.</p>
      ) : (
        <ol className="mt-4 space-y-2.5">
          {lista.map((v, i) => {
            const p = porId.get(v.id)!;
            const sobe = v.semana - v.antes;
            return (
              <li key={v.id} className="flex items-center gap-3">
                <span className="w-4 text-right text-sm font-bold text-suave">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2 text-sm">
                    <b className="truncate">{p.nome}</b>
                    <span className="shrink-0 tabular-nums text-suave">
                      {v.vistas}
                      {v.antes > 0 && sobe !== 0 && <span className={`ml-1.5 text-xs font-semibold ${sobe > 0 ? "text-green-700" : "text-red-600"}`}>{sobe > 0 ? "▲" : "▼"} {Math.abs(sobe)}</span>}
                    </span>
                  </span>
                  <span className="mt-1 block h-1.5 rounded-full bg-fundo"><span className="block h-full rounded-full bg-tinta/80" style={{ width: `${(v.vistas / max) * 100}%` }} /></span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {lista.length > 0 && ninguem.length > 0 && (
        <p className="mt-4 rounded-2xl bg-fundo p-3 text-sm text-suave">
          <b className="text-tinta">Ninguém abriu ainda:</b> {ninguem.slice(0, 6).map((p) => p.nome).join(", ")}{ninguem.length > 6 ? ` e mais ${ninguem.length - 6}` : ""}. Uma foto melhor ou um lugar mais alto no cardápio ajuda.
        </p>
      )}
    </div>
  );
}

function Numero({ rotulo, valor, extra }: { rotulo: string; valor: string; extra?: React.ReactNode }) {
  return (
    <div className="bg-white p-5">
      <p className="text-sm text-suave">{rotulo}</p>
      <p className="font-display mt-2 text-4xl tabular-nums">{valor}</p>
      {extra && <p className="mt-0.5 text-xs font-semibold">{extra}</p>}
    </div>
  );
}

/** Barras verticais de uma série só, com dica ao passar o mouse ou tocar. */
function Barras({ dados, formato, altura }: { dados: { rotulo: string; valor: number; dica: string }[]; formato: (n: number) => string; altura: string }) {
  const max = Math.max(1, ...dados.map((d) => d.valor));
  return (
    <div className="mt-4">
      <div className={`flex items-end gap-[2px] border-b border-linha ${altura}`}>
        {dados.map((d, i) => (
          <div key={i} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center outline-none" aria-label={`${d.dica}: ${formato(d.valor)}`}>
            <div className="w-full max-w-12 rounded-t-[4px] bg-tinta/80 transition group-hover:bg-tinta group-focus:bg-tinta" style={{ height: `${(d.valor / max) * 100}%`, minHeight: d.valor ? 2 : 0 }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-tinta px-2 py-1 text-xs text-white group-hover:block group-focus:block">
              <span className="text-white/70">{d.dica}</span> · <b>{formato(d.valor)}</b>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[11px] text-suave">
        {dados.map((d, i) => <span key={i} className="flex-1 truncate text-center">{d.rotulo}</span>)}
      </div>
    </div>
  );
}

"use client";

import { Bell, BellOff, Bike, Store, Users, Utensils, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Despachar } from "@/components/entregas";
import { usePlano, Bloqueio } from "@/components/plano";
import { Avatar } from "@/components/ui";
import { emitir } from "@/lib/integracoes";
import { pararSimulacao } from "@/lib/mapa";
import { ROTULO_PAGAMENTO, ROTULO_TIPO, brl, descreverEscolhas, hora } from "@/lib/formato";
import { useLoja } from "@/lib/store";
import type { Pedido, StatusPedido } from "@/lib/tipos";

const COLUNAS: { s: StatusPedido; t: string; prox?: StatusPedido; botao?: string }[] = [
  { s: "novo", t: "Novos", prox: "preparo", botao: "Aceitar e preparar" },
  { s: "preparo", t: "Em preparo", prox: "pronto", botao: "Marcar pronto" },
  { s: "pronto", t: "Prontos", prox: "concluido", botao: "Concluir" },
  { s: "a_caminho", t: "A caminho", prox: "concluido", botao: "Entregue" },
  { s: "concluido", t: "Concluídos" },
];

function bip() {
  try {
    const ctx = new AudioContext();
    [0, 0.18].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.15);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.16);
    });
  } catch {}
}

export default function Pedidos() {
  const { pro } = usePlano();
  const ligado = useLoja((s) => s.loja.pedidosOnline !== false);
  if (!pro) return <Bloqueio recurso="pedidos" />;
  if (!ligado)
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="font-display text-3xl font-extrabold">Pedidos desligados</h1>
        <p className="mt-2 text-suave">O seu cardápio está só para consulta. Ligue os pedidos para o cliente poder pedir por ele.</p>
        <a href="/painel/configuracoes" className="mt-6 inline-block rounded-2xl bg-tinta px-6 py-3.5 font-bold text-white">Abrir Configurações</a>
      </div>
    );
  return <Quadro />;
}

function Quadro() {
  const { pedidos, mudarStatus: mudar, entregadores } = useLoja();
  const mudarStatus = (id: string, s: StatusPedido) => {
    const p = pedidos.find((x) => x.id === id);
    if (s === "concluido" && p?.entregadorId) pararSimulacao(p.entregadorId);
    mudar(id, s);
    emitir("pedido.status", { pedido: p?.numero, status: s });
  };
  const [som, setSom] = useState(true);
  const visto = useRef(new Set(pedidos.map((p) => p.id)));

  useEffect(() => {
    const novos = pedidos.filter((p) => !visto.current.has(p.id));
    if (novos.length && som) bip();
    novos.forEach((p) => visto.current.add(p.id));
  }, [pedidos, som]);

  const hoje = pedidos.filter((p) => new Date(p.criadoEm).toDateString() === new Date().toDateString() && p.status !== "cancelado");
  const faturado = hoje.reduce((s, p) => s + p.total, 0);
  const grupos = hoje.filter((p) => p.grupo).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Pedidos</h1>
          <p className="text-suave">Chegam aqui na hora, com aviso sonoro.</p>
        </div>
        <button onClick={() => setSom(!som)} className="flex items-center gap-2 rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold">
          {som ? <Bell className="size-4" /> : <BellOff className="size-4" />} Som {som ? "ligado" : "desligado"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[["Pedidos hoje", String(hoje.length)], ["Faturado hoje", brl(faturado)], ["Pedidos em grupo", String(grupos)]].map(([t, v]) => (
          <div key={t} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs text-suave sm:text-sm">{t}</p>
            <p className="text-lg font-extrabold sm:text-2xl">{v}</p>
          </div>
        ))}
      </div>

      {pedidos.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-linha p-10 text-center text-suave">
          Nenhum pedido ainda. Abra o cardápio em outra aba e faça um pedido de teste: ele aparece aqui na hora.
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3 2xl:grid-cols-5">
        {COLUNAS.map((c) => {
          const lista = pedidos.filter((p) => p.status === c.s);
          return (
            <section key={c.s} className="rounded-3xl bg-linha/50 p-3">
              <h2 className="flex items-center justify-between px-2 pb-3 font-bold">
                {c.t} <span className="rounded-full bg-white px-2 text-sm">{lista.length}</span>
              </h2>
              <div className="space-y-3">
                {lista.map((p) => (
                  <CartaoPedido key={p.id} p={p} saiu={() => mudarStatus(p.id, "a_caminho")} entregador={entregadores.find((e) => e.id === p.entregadorId)?.nome} botao={c.botao} avancar={c.prox ? () => mudarStatus(p.id, c.prox!) : undefined} cancelar={() => mudarStatus(p.id, "cancelado")} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function CartaoPedido({ p, botao, avancar, cancelar, entregador, saiu }: { p: Pedido; botao?: string; avancar?: () => void; cancelar: () => void; entregador?: string; saiu: () => void }) {
  const { pro } = usePlano();
  const produtos = useLoja((s) => s.produtos);
  const codigoDe = (id: string) => produtos.find((x) => x.id === id)?.codigo;
  const Icone = p.tipo === "entrega" ? Bike : p.tipo === "mesa" ? Utensils : Store;
  return (
    <article className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-extrabold">#{p.numero} · {p.cliente}</p>
          <p className="flex items-center gap-1.5 text-xs text-suave">
            <Icone className="size-3.5" /> {ROTULO_TIPO[p.tipo]}{p.mesa ? ` ${p.mesa}` : ""} · {hora(p.criadoEm)}
          </p>
        </div>
        {p.status === "novo" && (
          <button onClick={cancelar} aria-label="Recusar pedido" className="grid size-7 place-items-center rounded-full text-suave hover:bg-red-50 hover:text-red-600"><X className="size-4" /></button>
        )}
      </div>
      {p.grupo && (
        <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-fundo px-2 py-1 text-xs font-semibold">
          <Users className="size-3.5" /> Grupo de {p.grupo.participantes.length} · {p.grupo.divisao === "igual" ? "dividir igual" : "cada um paga o seu"}
        </p>
      )}
      <ul className="mt-3 space-y-1.5 text-sm">
        {p.itens.map((i) => {
          const dono = p.grupo?.participantes.find((x) => x.id === i.participanteId);
          return (
            <li key={i.uid} className="flex gap-2">
              {dono && <Avatar nome={dono.nome} cor={dono.cor} tamanho="size-5" />}
              <span>
                <b>{i.qtd}x</b> {codigoDe(i.produtoId) && <span className="font-mono text-xs text-suave">[{codigoDe(i.produtoId)}]</span>} {i.nome}
                {i.escolhas.length > 0 && <span className="block text-xs text-suave">{descreverEscolhas(i.escolhas)}</span>}
                {i.obs && <span className="block text-xs italic text-red-700">Obs.: {i.obs}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {p.endereco && <p className="mt-2 text-xs text-suave">{p.endereco}</p>}
      <p className="mt-2 flex justify-between border-t border-linha pt-2 text-sm">
        <span className="text-suave">{ROTULO_PAGAMENTO[p.pagamento]}{p.trocoPara ? ` · troco p/ ${brl(p.trocoPara)}` : ""}</span>
        <b>{brl(p.total)}</b>
      </p>
      {p.status === "a_caminho" && entregador && <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold"><Bike className="size-3.5" /> Com {entregador}</p>}
      {p.status === "pronto" && p.tipo === "entrega" ? (
        pro ? <Despachar pedido={p} compacto /> : <button onClick={saiu} className="mt-3 w-full rounded-xl bg-tinta py-2.5 text-sm font-bold text-white">Saiu para entrega</button>
      ) : avancar && botao && (
        <button onClick={avancar} className="mt-3 w-full rounded-xl bg-tinta py-2.5 text-sm font-bold text-white">{botao}</button>
      )}
    </article>
  );
}

"use client";

import { Check, ChefHat, Clock, ExternalLink, MapPin, MessageCircle, Navigation, PackageCheck, Pause, Play, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Despachar, gpsAoVivo } from "@/components/entregas";
import { Mapa, type Marcador } from "@/components/Mapa";
import { Avatar, Campo, Folha, estiloInput, useDialogo } from "@/components/ui";
import { CORES_PESSOA, brl, hora, novoId } from "@/lib/formato";
import { emitir } from "@/lib/integracoes";
import { distanciaKm, minutosAte, pararSimulacao, simulando, simularTrajeto } from "@/lib/mapa";
import { SoPro } from "@/components/plano";
import { useLoja } from "@/lib/store";
import type { Entregador, Pedido, Ponto } from "@/lib/tipos";

export default function Pagina() {
  return <SoPro recurso="entregas"><Entregas /></SoPro>;
}

function Entregas() {
  const { pedidos, entregadores, loja, mudarStatus, salvarEntregador, removerEntregador } = useLoja();
  const { confirmar, dialogo } = useDialogo();
  const [foco, setFoco] = useState<string | null>(null);
  const [editando, setEditando] = useState<Entregador | null>(null);
  const [, forcar] = useState(0);

  const entregas = pedidos.filter((p) => p.tipo === "entrega" && p.status !== "concluido" && p.status !== "cancelado");
  const preparando = entregas.filter((p) => p.status === "novo" || p.status === "preparo");
  const prontos = entregas.filter((p) => p.status === "pronto");
  const aCaminho = entregas.filter((p) => p.status === "a_caminho");
  const entregadorDe = (p: Pedido) => entregadores.find((e) => e.id === p.entregadorId);
  const emEntrega = new Set(aCaminho.map((p) => p.entregadorId));

  const marcadores = useMemo<Marcador[]>(() => {
    const m: Marcador[] = [{ id: "loja", ponto: loja.local, tipo: "loja", rotulo: loja.nome }];
    for (const p of entregas) if (p.destino) m.push({ id: `c-${p.id}`, ponto: p.destino, tipo: "cliente", rotulo: `#${p.numero} ${p.cliente.split(" ")[0]}`, ao_clicar: () => setFoco(p.id) });
    for (const e of entregadores) if (e.posicao && emEntrega.has(e.id)) m.push({ id: `m-${e.id}`, ponto: e.posicao, tipo: "moto", rotulo: e.nome, cor: e.cor });
    return m;
  }, [entregas, entregadores, loja, emEntrega]); // eslint-disable-line react-hooks/exhaustive-deps

  const linhas = useMemo(
    () =>
      aCaminho
        .map((p) => {
          const e = entregadorDe(p);
          return e?.posicao && p.destino ? ([e.posicao, p.destino, e.cor] as [Ponto, Ponto, string]) : null;
        })
        .filter(Boolean) as [Ponto, Ponto, string][],
    [aCaminho, entregadores], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const entregue = (p: Pedido) => {
    if (p.entregadorId) pararSimulacao(p.entregadorId);
    mudarStatus(p.id, "concluido");
    emitir("pedido.status", { pedido: p.numero, status: "concluido" });
  };

  const chaveEnquadrar = entregas.map((p) => `${p.id}${p.destino ? 1 : 0}`).join();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Entregas</h1>
          <p className="text-suave">Onde está cada pedido e cada entregador, ao vivo.</p>
        </div>
        <div className="flex gap-2 text-sm">
          {[
            [ChefHat, "Preparando", preparando.length],
            [PackageCheck, "Prontos", prontos.length],
            [Navigation, "A caminho", aCaminho.length],
          ].map(([I, t, n]) => {
            const Icone = I as React.ElementType;
            return (
              <span key={t as string} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold shadow-sm">
                <Icone className="size-4" /> {t as string} <b>{n as number}</b>
              </span>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Mapa marcadores={marcadores} linhas={linhas} ajustar={chaveEnquadrar} className="h-[420px] rounded-3xl shadow-sm xl:h-[calc(100dvh-10rem)]" />

        <div className="space-y-4 xl:max-h-[calc(100dvh-10rem)] xl:overflow-y-auto">
          {/* A caminho */}
          <Bloco titulo="A caminho" vazio="Nenhum pedido na rua agora.">
            {aCaminho.map((p) => {
              const e = entregadorDe(p);
              const km = e?.posicao && p.destino ? distanciaKm(e.posicao, p.destino) : null;
              const gps = gpsAoVivo(e?.posicao?.em, e?.posicao?.origem);
              const sim = e ? simulando(e.id) : false;
              return (
                <article key={p.id} onClick={() => setFoco(p.id)} className={`rounded-2xl border bg-white p-4 ${foco === p.id ? "border-tinta" : "border-transparent"}`}>
                  <div className="flex items-center gap-3">
                    {e && <Avatar nome={e.nome} cor={e.cor} tamanho="size-9" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">#{p.numero} · {p.cliente}</p>
                      <p className="truncate text-xs text-suave">{e?.nome ?? "Sem entregador"} · {p.endereco}</p>
                    </div>
                    {km !== null && (
                      <div className="text-right">
                        <p className="font-extrabold">{km < 0.05 ? "Chegou" : `${minutosAte(km)} min`}</p>
                        <p className="text-xs text-suave">{km.toFixed(1).replace(".", ",")} km</p>
                      </div>
                    )}
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-suave">
                    <span className={`size-1.5 rounded-full ${gps ? "bg-green-600" : sim ? "bg-amber-500" : "bg-suave"}`} />
                    {gps ? "GPS do entregador ao vivo" : sim ? "Trajeto simulado" : "Sem posição ao vivo"}
                    {e?.posicao && ` · atualizado ${hora(e.posicao.em)}`}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={(ev) => { ev.stopPropagation(); entregue(p); }} className="flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-sm font-bold text-white">
                      <Check className="size-4" /> Entregue
                    </button>
                    {e && p.destino && !gps && (
                      <button
                        onClick={(ev) => { ev.stopPropagation(); if (sim) pararSimulacao(e.id); else simularTrajeto(e.id, p.destino!, 60); forcar((x) => x + 1); }}
                        className="flex items-center gap-1.5 rounded-xl border border-linha px-3 py-2 text-sm font-semibold"
                      >
                        {sim ? <Pause className="size-4" /> : <Play className="size-4" />} {sim ? "Pausar" : "Simular trajeto"}
                      </button>
                    )}
                    <Link href={`/pedido/${p.id}`} target="_blank" onClick={(ev) => ev.stopPropagation()} className="flex items-center gap-1.5 rounded-xl border border-linha px-3 py-2 text-sm font-semibold">
                      <ExternalLink className="size-4" /> Visão do cliente
                    </Link>
                  </div>
                </article>
              );
            })}
          </Bloco>

          {/* Prontos */}
          <Bloco titulo="Prontos para sair" vazio="Nenhum pedido esperando entregador.">
            {prontos.map((p) => (
              <article key={p.id} className="rounded-2xl bg-white p-4">
                <p className="font-bold">#{p.numero} · {p.cliente} <span className="font-normal text-suave">· {brl(p.total)}</span></p>
                <p className="flex items-center gap-1 text-xs text-suave"><MapPin className="size-3" /> {p.endereco}</p>
                <Despachar pedido={p} compacto />
              </article>
            ))}
          </Bloco>

          {/* Preparando */}
          <Bloco titulo="Na cozinha" vazio="Nada sendo preparado.">
            {preparando.map((p) => (
              <article key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-4">
                <span className={`grid size-9 place-items-center rounded-full ${p.status === "novo" ? "bg-amber-100 text-amber-800" : "bg-fundo"}`}>
                  {p.status === "novo" ? <Clock className="size-4" /> : <ChefHat className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">#{p.numero} · {p.cliente}</p>
                  <p className="text-xs text-suave">{p.status === "novo" ? "Aguardando aceitar" : "Em preparo"} · desde {hora(p.historico[p.historico.length - 1].em)}</p>
                </div>
                <button
                  onClick={() => { const s = p.status === "novo" ? "preparo" : "pronto"; mudarStatus(p.id, s); emitir("pedido.status", { pedido: p.numero, status: s }); }}
                  className="rounded-xl border border-linha px-3 py-2 text-sm font-semibold"
                >
                  {p.status === "novo" ? "Aceitar" : "Pronto"}
                </button>
              </article>
            ))}
          </Bloco>

          {/* Entregadores */}
          <section className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-bold">Entregadores</h2>
              <button
                onClick={() => setEditando({ id: novoId(), nome: "", telefone: "", veiculo: "Moto", cor: CORES_PESSOA[entregadores.length % CORES_PESSOA.length], ativo: true })}
                className="flex items-center gap-1 text-sm font-bold"
              >
                <Plus className="size-4" /> Novo
              </button>
            </div>
            <ul className="divide-y divide-linha">
              {entregadores.map((e) => {
                const ocupado = emEntrega.has(e.id);
                return (
                  <li key={e.id} className="flex items-center gap-3 py-2.5">
                    <Avatar nome={e.nome} cor={e.cor} />
                    <button onClick={() => setEditando(e)} className="min-w-0 flex-1 text-left">
                      <p className="font-semibold">{e.nome}</p>
                      <p className="text-xs text-suave">{!e.ativo ? "Folga" : ocupado ? "Em entrega" : "Livre"} · {e.veiculo}</p>
                    </button>
                    <a href={`https://wa.me/${e.telefone}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${e.nome}`} className="grid size-8 place-items-center rounded-full hover:bg-fundo"><MessageCircle className="size-4" /></a>
                    <Link href={`/entregador/${e.id}`} target="_blank" className="rounded-lg border border-linha px-2 py-1 text-xs font-semibold">App</Link>
                    <button
                      role="switch" aria-checked={e.ativo} aria-label={`${e.nome} trabalhando hoje`}
                      onClick={() => salvarEntregador({ ...e, ativo: !e.ativo })}
                      className={`h-5 w-9 shrink-0 rounded-full p-0.5 ${e.ativo ? "bg-green-600" : "bg-linha"}`}
                    >
                      <span className={`block size-4 rounded-full bg-white transition ${e.ativo ? "translate-x-4" : ""}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-suave">“App” abre a tela do entregador. No celular dele, ela manda a localização pelo GPS.</p>
          </section>
        </div>
      </div>

      <Folha aberta={!!editando} fechar={() => setEditando(null)} titulo={editando?.nome || "Novo entregador"} largura="max-w-md">
        {editando && (
          <EditorEntregador
            key={editando.id}
            inicial={editando}
            salvar={(e) => { salvarEntregador(e); setEditando(null); }}
            remover={entregadores.some((x) => x.id === editando.id) ? async () => {
              if (await confirmar(`Remover ${editando.nome}?`, undefined, "Remover")) { removerEntregador(editando.id); setEditando(null); }
            } : undefined}
          />
        )}
      </Folha>
      {dialogo}
    </div>
  );
}

function Bloco({ titulo, vazio, children }: { titulo: string; vazio: string; children: React.ReactNode }) {
  const lista = Array.isArray(children) ? children : [children];
  return (
    <section className="space-y-2 rounded-3xl bg-linha/50 p-3">
      <h2 className="px-1 font-bold">{titulo}</h2>
      {lista.filter(Boolean).length ? children : <p className="px-1 pb-1 text-sm text-suave">{vazio}</p>}
    </section>
  );
}

function EditorEntregador({ inicial, salvar, remover }: { inicial: Entregador; salvar: (e: Entregador) => void; remover?: () => void }) {
  const [e, setE] = useState(inicial);
  return (
    <form className="space-y-4 px-5 py-5" onSubmit={(ev) => { ev.preventDefault(); if (e.nome.trim()) salvar({ ...e, nome: e.nome.trim() }); }}>
      <Campo rotulo="Nome"><input autoFocus className={estiloInput} value={e.nome} onChange={(x) => setE({ ...e, nome: x.target.value })} /></Campo>
      <Campo rotulo="WhatsApp (com DDI)"><input className={estiloInput} inputMode="tel" value={e.telefone} onChange={(x) => setE({ ...e, telefone: x.target.value.replace(/\D/g, "") })} placeholder="5511999999999" /></Campo>
      <Campo rotulo="Veículo"><input className={estiloInput} value={e.veiculo} onChange={(x) => setE({ ...e, veiculo: x.target.value })} placeholder="Moto · placa" /></Campo>
      <div className="flex gap-2">
        {remover && <button type="button" onClick={remover} className="rounded-2xl border border-linha px-4 text-red-600"><Trash2 className="size-4" /></button>}
        <button disabled={!e.nome.trim()} className="flex-1 rounded-2xl bg-tinta py-3 font-bold text-white disabled:opacity-40">Salvar</button>
      </div>
    </form>
  );
}

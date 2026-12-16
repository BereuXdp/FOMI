"use client";

import { Bike, Check, ChefHat, MessageCircle, PackageCheck, Receipt } from "lucide-react";
import { Mapa } from "@/components/Mapa";
import { Avatar as AvatarEntregador } from "@/components/ui";
import { distanciaKm, minutosAte } from "@/lib/mapa";
import Link from "next/link";
import { use } from "react";
import { dividir } from "@/components/cardapio/Sacola";
import { TemaLoja } from "@/components/TemaLoja";
import { Avatar } from "@/components/ui";
import { ROTULO_PAGAMENTO, ROTULO_TIPO, brl, descreverEscolhas, hora } from "@/lib/formato";
import { useAoVivo } from "@/lib/api";
import type { Entregador, Loja, Pedido, StatusPedido } from "@/lib/tipos";

type Etapa = { s: StatusPedido; t: string; icone: React.ElementType };
const etapasDe = (p: Pedido): Etapa[] =>
  p.tipo === "entrega"
    ? [
        { s: "novo", t: "Pedido recebido", icone: Receipt },
        { s: "preparo", t: "Em preparo", icone: ChefHat },
        { s: "pronto", t: "Pronto, esperando o entregador", icone: PackageCheck },
        { s: "a_caminho", t: "Saiu para entrega", icone: Bike },
        { s: "concluido", t: "Entregue", icone: Check },
      ]
    : [
        { s: "novo", t: "Pedido recebido", icone: Receipt },
        { s: "preparo", t: "Em preparo", icone: ChefHat },
        { s: "pronto", t: p.tipo === "mesa" ? "Pronto, já vai para a mesa" : "Pronto para retirar", icone: PackageCheck },
        { s: "concluido", t: p.tipo === "mesa" ? "Servido" : "Retirado", icone: Check },
      ];

export default function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { dados, erro } = useAoVivo<{ pedido: Pedido; loja: Loja; entregador?: Entregador }>(`/api/pedidos/${id}`, 3000);
  if (erro) return <p className="p-10 text-center">{erro.status === 404 ? "Pedido não encontrado." : erro.message}</p>;
  if (!dados) return null;
  const { pedido: p, loja } = dados;

  const ETAPAS = etapasDe(p);
  const atual = ETAPAS.findIndex((e) => e.s === p.status);
  const moto = dados.entregador;
  const km = moto?.posicao && p.destino ? distanciaKm(moto.posicao, p.destino) : null;
  const quando = (s: StatusPedido) => p.historico.find((h) => h.status === s)?.em;

  return (
    <TemaLoja loja={loja}>
      <main className="mx-auto max-w-lg space-y-4 px-4 py-8">
        <div className="text-center">
          <p className="text-sm text-suave">{loja.nome}</p>
          <h1 className="text-3xl font-extrabold">Pedido #{p.numero}</h1>
          <p className="text-suave">{ROTULO_TIPO[p.tipo]}{p.mesa ? ` ${p.mesa}` : ""} · {hora(p.criadoEm)}</p>
        </div>

        {moto && (
          <section className="overflow-hidden rounded-3xl bg-white shadow-sm">
            <Mapa
              className="h-64"
              ajustar={p.id}
              marcadores={[
                { id: "loja", ponto: loja.local, tipo: "loja", rotulo: loja.nome },
                ...(p.destino ? [{ id: "casa", ponto: p.destino, tipo: "cliente" as const, rotulo: "Você" }] : []),
                ...(moto.posicao ? [{ id: "moto", ponto: moto.posicao, tipo: "moto" as const, rotulo: moto.nome, cor: moto.cor }] : []),
              ]}
              linhas={moto.posicao && p.destino ? [[moto.posicao, p.destino, moto.cor]] : []}
            />
            <div className="flex items-center gap-3 p-4">
              <AvatarEntregador nome={moto.nome} cor={moto.cor} tamanho="size-10" />
              <div className="flex-1">
                <p className="font-bold">{moto.nome} está a caminho</p>
                <p className="text-sm text-suave">{moto.veiculo}</p>
              </div>
              {km !== null && (
                <div className="text-right">
                  <p className="text-xl font-extrabold">{km < 0.05 ? "Chegando!" : `${minutosAte(km)} min`}</p>
                  <p className="text-xs text-suave">{km.toFixed(1).replace(".", ",")} km</p>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="rounded-3xl bg-white p-5 shadow-sm">
          {p.status === "cancelado" ? (
            <p className="text-center font-bold text-red-600">Este pedido foi cancelado pela loja.</p>
          ) : (
            <ol className="space-y-4">
              {ETAPAS.map((e, i) => {
                const feito = i <= atual;
                const Icone = e.icone;
                return (
                  <li key={e.s} className="flex items-center gap-3">
                    <span className={`grid size-10 place-items-center rounded-full ${feito ? "bg-cor text-white" : "bg-fundo text-suave"} ${i === atual ? "ring-4 ring-black/5" : ""}`}>
                      <Icone className="size-5" />
                    </span>
                    <span className={`flex-1 font-semibold ${feito ? "" : "text-suave"}`}>{e.t}</span>
                    {quando(e.s) && <span className="text-sm text-suave">{hora(quando(e.s)!)}</span>}
                  </li>
                );
              })}
            </ol>
          )}
          <p className="mt-4 text-center text-xs text-suave">Esta tela se atualiza sozinha quando a loja muda o status.</p>
        </section>

        {p.grupo && <Divisao p={p} />}

        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <ul className="space-y-2 text-sm">
            {p.itens.map((i) => (
              <li key={i.uid} className="flex justify-between gap-3">
                <span>
                  <b>{i.qtd}x</b> {i.nome}
                  {i.escolhas.length > 0 && <span className="block text-xs text-suave">{descreverEscolhas(i.escolhas)}</span>}
                </span>
                <span className="tabular-nums">{brl(i.precoUnit * i.qtd)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-linha pt-3 text-sm">
            <div className="flex justify-between"><span>Entrega</span><span>{p.taxa ? brl(p.taxa) : "Grátis"}</span></div>
            <div className="flex justify-between text-base font-bold"><span>Total</span><span>{brl(p.total)}</span></div>
            <p className="text-suave">Pagamento: {ROTULO_PAGAMENTO[p.pagamento]}{p.trocoPara ? ` (troco para ${brl(p.trocoPara)})` : ""}</p>
          </div>
        </section>

        <a
          href={`https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(textoWhatsApp(p))}`}
          target="_blank" rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 font-bold text-white"
        >
          <MessageCircle className="size-5" /> Falar com a loja no WhatsApp
        </a>
        <Link href={`/loja/${loja.slug}${p.mesa ? `?mesa=${p.mesa}` : ""}`} className="block text-center font-semibold text-suave">Voltar ao cardápio</Link>
      </main>
    </TemaLoja>
  );
}

function Divisao({ p }: { p: Pedido }) {
  const partes = dividir({ participantes: p.grupo!.participantes, itens: p.itens }, p.grupo!.divisao, p.taxa);
  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <p className="mb-3 font-bold">{p.grupo!.divisao === "igual" ? "Conta dividida igual" : "Cada um paga o seu"}</p>
      <ul className="space-y-2">
        {partes.map(({ p: pessoa, valor }) => (
          <li key={pessoa.id} className="flex items-center gap-2.5">
            <Avatar nome={pessoa.nome} cor={pessoa.cor} />
            <span className="flex-1">{pessoa.nome}</span>
            <b className="tabular-nums">{brl(valor)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

function textoWhatsApp(p: Pedido) {
  const linhas = [
    `Olá! Pedido #${p.numero} (${ROTULO_TIPO[p.tipo]}${p.mesa ? ` ${p.mesa}` : ""})`,
    ...p.itens.map((i) => `• ${i.qtd}x ${i.nome}${i.escolhas.length ? ` (${descreverEscolhas(i.escolhas)})` : ""}${i.obs ? ` - ${i.obs}` : ""}`),
    `Total: ${brl(p.total)} · ${ROTULO_PAGAMENTO[p.pagamento]}`,
    p.endereco ? `Endereço: ${p.endereco}` : "",
    `Nome: ${p.cliente}`,
  ];
  return linhas.filter(Boolean).join("\n");
}

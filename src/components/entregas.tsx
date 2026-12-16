"use client";

import { Bike } from "lucide-react";
import { useState } from "react";
import { emitir } from "@/lib/integracoes";
import { localizarPedido, simularTrajeto } from "@/lib/mapa";
import { useLoja } from "@/lib/store";
import type { Pedido } from "@/lib/tipos";

/** Um GPS que mandou posição nos últimos 2 minutos conta como "ao vivo". */
export const gpsAoVivo = (em?: number, origem?: string) => origem === "gps" && !!em && Date.now() - em < 120_000;

/** Escolhe o entregador e manda o pedido sair. Sem GPS do entregador, simula o trajeto. */
export function Despachar({ pedido, compacto }: { pedido: Pedido; compacto?: boolean }) {
  const { entregadores, pedidos, atribuirEntregador } = useLoja();
  const ocupados = new Set(pedidos.filter((p) => p.status === "a_caminho").map((p) => p.entregadorId));
  const disponiveis = entregadores.filter((e) => e.ativo);
  const [escolhido, setEscolhido] = useState(disponiveis.find((e) => !ocupados.has(e.id))?.id ?? disponiveis[0]?.id ?? "");
  const [indo, setIndo] = useState(false);

  const despachar = async () => {
    if (!escolhido) return;
    setIndo(true);
    if (!pedido.destino && pedido.endereco) await localizarPedido(pedido.id, pedido.endereco);
    atribuirEntregador(pedido.id, escolhido);
    emitir("pedido.status", { pedido: pedido.numero, status: "a_caminho", entregador: entregadores.find((e) => e.id === escolhido)?.nome });
    const e = useLoja.getState().entregadores.find((x) => x.id === escolhido);
    const destino = useLoja.getState().pedidos.find((p) => p.id === pedido.id)?.destino;
    if (destino && !gpsAoVivo(e?.posicao?.em, e?.posicao?.origem)) simularTrajeto(escolhido, destino, 75);
    setIndo(false);
  };

  if (!disponiveis.length) return <p className="text-xs text-suave">Nenhum entregador trabalhando hoje.</p>;
  return (
    <div className={`flex gap-2 ${compacto ? "mt-3" : ""}`}>
      <select value={escolhido} onChange={(e) => setEscolhido(e.target.value)} aria-label="Entregador" className="min-w-0 flex-1 rounded-xl border border-linha bg-white px-2 py-2 text-sm">
        {disponiveis.map((e) => (
          <option key={e.id} value={e.id}>{e.nome}{ocupados.has(e.id) ? " (em entrega)" : ""}</option>
        ))}
      </select>
      <button onClick={despachar} disabled={indo} className="flex items-center gap-1.5 rounded-xl bg-tinta px-3 py-2 text-sm font-bold text-white disabled:opacity-50">
        <Bike className="size-4" /> {indo ? "…" : "Despachar"}
      </button>
    </div>
  );
}

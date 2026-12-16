"use client";

import { Check, LocateFixed, LocateOff, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { use, useEffect, useRef, useState } from "react";
import { Mapa, type Marcador } from "@/components/Mapa";
import { brl, descreverEscolhas, ROTULO_PAGAMENTO } from "@/lib/formato";
import { api, useAoVivo } from "@/lib/api";
import { distanciaKm, minutosAte, pararSimulacao } from "@/lib/mapa";
import type { Entregador, Loja, Pedido } from "@/lib/tipos";

/**
 * Tela do entregador (abre no celular dele, sem instalar nada).
 * Com "Compartilhar minha localização" ligado, o GPS do celular atualiza o mapa
 * da loja e do cliente (a posição vai para o servidor).
 */
export default function AppEntregador({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { dados, erro: falha } = useAoVivo<{ loja: Loja; eu: Entregador; pedido: Pedido | null }>(`/api/entregadores/${id}`, 4000);
  const [gps, setGps] = useState(false);
  const [erro, setErro] = useState("");
  const [minhaPosicao, setMinhaPosicao] = useState<Entregador["posicao"]>();
  const [entregue, setEntregue] = useState<string | null>(null);
  const vigia = useRef<number | null>(null);

  const moverEntregador = (p: { lat: number; lng: number }) => {
    setMinhaPosicao({ ...p, em: Date.now(), origem: "gps" });
    api(`/api/entregadores/${id}`, "POST", { ...p, origem: "gps" }).catch(() => {});
  };
  const concluir = async (pedidoId: string) => {
    try {
      await api(`/api/pedidos/${pedidoId}`, "PATCH", { status: "concluido", entregador: id });
      setEntregue(pedidoId);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para marcar como entregue.");
    }
  };

  useEffect(() => () => { if (vigia.current !== null) navigator.geolocation.clearWatch(vigia.current); }, []);

  const ligarGps = () => {
    if (gps) {
      if (vigia.current !== null) navigator.geolocation.clearWatch(vigia.current);
      vigia.current = null;
      setGps(false);
      return;
    }
    if (!("geolocation" in navigator)) return setErro("Este celular não tem GPS disponível no navegador.");
    setErro("");
    pararSimulacao(id);
    vigia.current = navigator.geolocation.watchPosition(
      (pos) => { moverEntregador({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setGps(true); },
      (e) => { setErro(e.code === 1 ? "Permita o acesso à localização para a loja e o cliente verem você no mapa." : "Não consegui pegar o GPS agora."); setGps(false); },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
  };

  if (falha && !dados) return <p className="p-10 text-center">{falha.status === 404 ? "Entregador não encontrado." : falha.message}</p>;
  if (!dados) return null;
  const { loja } = dados;
  const eu = { ...dados.eu, posicao: minhaPosicao ?? dados.eu.posicao };
  // logo depois de marcar como entregue, não mostra mais o pedido (a próxima busca já vem sem ele)
  const pedido = dados.pedido && dados.pedido.id !== entregue ? dados.pedido : undefined;

  const km = eu.posicao && pedido?.destino ? distanciaKm(eu.posicao, pedido.destino) : null;
  const marcadores: Marcador[] = [{ id: "loja", ponto: loja.local, tipo: "loja", rotulo: loja.nome }];
  if (pedido?.destino) marcadores.push({ id: "cliente", ponto: pedido.destino, tipo: "cliente", rotulo: pedido.cliente.split(" ")[0] });
  if (eu.posicao) marcadores.push({ id: "eu", ponto: eu.posicao, tipo: "moto", rotulo: "Você", cor: eu.cor });

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-fundo">
      <header className="flex items-center justify-between bg-tinta px-5 py-4 text-white">
        <div>
          <p className="text-xs opacity-70">{loja.nome}</p>
          <p className="text-lg font-extrabold">Olá, {eu.nome}</p>
        </div>
        <button onClick={ligarGps} className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold ${gps ? "bg-green-500" : "bg-white/15"}`}>
          {gps ? <LocateFixed className="size-4" /> : <LocateOff className="size-4" />} {gps ? "GPS ligado" : "Ligar GPS"}
        </button>
      </header>
      {erro && <p className="bg-red-50 px-5 py-3 text-sm font-semibold text-red-700">{erro}</p>}

      <Mapa marcadores={marcadores} linhas={eu.posicao && pedido?.destino ? [[eu.posicao, pedido.destino, eu.cor]] : []} ajustar={pedido?.id ?? "sem"} className="h-72" />

      {!pedido ? (
        <div className="p-8 text-center">
          <p className="text-lg font-bold">Nenhuma entrega agora</p>
          <p className="text-suave">Quando a loja te mandar um pedido, ele aparece aqui.</p>
        </div>
      ) : (
        <div className="space-y-4 p-5">
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-suave">Pedido #{pedido.numero}</p>
                <p className="text-xl font-extrabold">{pedido.cliente}</p>
              </div>
              {km !== null && (
                <div className="text-right">
                  <p className="text-xl font-extrabold">{minutosAte(km)} min</p>
                  <p className="text-sm text-suave">{km.toFixed(1).replace(".", ",")} km</p>
                </div>
              )}
            </div>
            <p className="mt-3 flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0" /> {pedido.endereco}</p>
            <p className="mt-2 text-sm text-suave">
              Cobrar: <b className="text-tinta">{brl(pedido.total)}</b> · {ROTULO_PAGAMENTO[pedido.pagamento]}
              {pedido.trocoPara ? ` · levar troco para ${brl(pedido.trocoPara)}` : ""}
            </p>
            <ul className="mt-3 space-y-1 border-t border-linha pt-3 text-sm">
              {pedido.itens.map((i) => (
                <li key={i.uid}><b>{i.qtd}x</b> {i.nome}{i.escolhas.length ? <span className="text-suave"> ({descreverEscolhas(i.escolhas)})</span> : null}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {pedido.destino && (
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${pedido.destino.lat},${pedido.destino.lng}&travelmode=driving`} target="_blank" rel="noreferrer"
                className="flex flex-col items-center gap-1 rounded-2xl bg-white p-3 text-sm font-semibold shadow-sm">
                <Navigation className="size-5" /> Rota
              </a>
            )}
            <a href={`tel:${pedido.telefone.replace(/\D/g, "")}`} className="flex flex-col items-center gap-1 rounded-2xl bg-white p-3 text-sm font-semibold shadow-sm">
              <Phone className="size-5" /> Ligar
            </a>
            <a href={`https://wa.me/55${pedido.telefone.replace(/\D/g, "").replace(/^55/, "")}`} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl bg-white p-3 text-sm font-semibold shadow-sm">
              <MessageCircle className="size-5" /> WhatsApp
            </a>
          </div>

          <button
            onClick={() => { pararSimulacao(id); concluir(pedido.id); }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-green-600 py-4 text-lg font-bold text-white"
          >
            <Check className="size-5" /> Entreguei
          </button>
        </div>
      )}
    </main>
  );
}

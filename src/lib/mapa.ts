"use client";

import { useLoja } from "./store";
import type { Ponto } from "./tipos";

/** Distância em km entre dois pontos. */
export function distanciaKm(a: Ponto, b: Ponto) {
  const R = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Minutos estimados de moto na cidade (~22 km/h de média, contando trânsito). */
export const minutosAte = (km: number) => Math.max(1, Math.round((km / 22) * 60));

/**
 * Acha o endereço no mapa (OpenStreetMap / Nominatim, gratuito).
 * No produto real, trocar por um serviço pago com limite maior (Google, Mapbox) e chamar pelo servidor.
 */
export async function localizar(endereco: string, perto?: Ponto): Promise<Ponto | null> {
  try {
    const q = new URLSearchParams({ q: endereco, format: "json", limit: "1", countrycodes: "br" });
    if (perto) q.set("viewbox", `${perto.lng - 0.3},${perto.lat + 0.3},${perto.lng + 0.3},${perto.lat - 0.3}`);
    const r = await fetch(`https://nominatim.openstreetmap.org/search?${q}`, { headers: { "Accept-Language": "pt-BR" } });
    const d = await r.json();
    return d[0] ? { lat: Number(d[0].lat), lng: Number(d[0].lon) } : null;
  } catch {
    return null;
  }
}

/** Ponto aleatório a 1–4 km da loja (quando o endereço não é encontrado, no protótipo). */
export function pontoPerto(c: Ponto): Ponto {
  const km = 1 + Math.random() * 3;
  const ang = Math.random() * Math.PI * 2;
  return { lat: c.lat + (km / 111) * Math.sin(ang), lng: c.lng + (km / (111 * Math.cos((c.lat * Math.PI) / 180))) * Math.cos(ang) };
}

/** Localiza o endereço do pedido e guarda no pedido (roda em segundo plano). */
export async function localizarPedido(pedidoId: string, endereco: string) {
  const { loja, definirDestino } = useLoja.getState();
  const achado = await localizar(endereco, loja.local);
  // endereço longe demais da loja quase sempre é um acerto errado: usa um ponto próximo
  const ok = achado && distanciaKm(achado, loja.local) < 40;
  definirDestino(pedidoId, ok ? achado! : pontoPerto(loja.local));
}

// ------------------------------------------------------------------ simulação do trajeto

const rodando = new Map<string, ReturnType<typeof setInterval>>();

/**
 * Faz o entregador andar da posição atual até o destino (para demonstrar sem GPS de verdade).
 * Uma pequena curva deixa o caminho com cara de rua, não de linha reta.
 */
export function simularTrajeto(entregadorId: string, destino: Ponto, segundos = 60) {
  pararSimulacao(entregadorId);
  const inicio = useLoja.getState().entregadores.find((e) => e.id === entregadorId)?.posicao ?? useLoja.getState().loja.local;
  const passos = Math.max(10, Math.round(segundos));
  let i = 0;
  const id = setInterval(() => {
    i++;
    const t = i / passos;
    const curva = Math.sin(t * Math.PI) * 0.15;
    const lat = inicio.lat + (destino.lat - inicio.lat) * t + (destino.lng - inicio.lng) * curva * 0.3;
    const lng = inicio.lng + (destino.lng - inicio.lng) * t - (destino.lat - inicio.lat) * curva * 0.3;
    useLoja.getState().moverEntregador(entregadorId, i >= passos ? destino : { lat, lng }, "simulado");
    if (i >= passos) pararSimulacao(entregadorId);
  }, 1000);
  rodando.set(entregadorId, id);
}

export function pararSimulacao(entregadorId: string) {
  const id = rodando.get(entregadorId);
  if (id) clearInterval(id);
  rodando.delete(entregadorId);
}

export const simulando = (entregadorId: string) => rodando.has(entregadorId);

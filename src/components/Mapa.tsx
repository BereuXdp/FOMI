"use client";

import "leaflet/dist/leaflet.css";
import type * as L from "leaflet";
import { useEffect, useRef } from "react";
import type { Ponto } from "@/lib/tipos";

export type Marcador = {
  id: string;
  ponto: Ponto;
  tipo: "loja" | "cliente" | "moto";
  rotulo: string;
  cor?: string;
  ao_clicar?: () => void;
};

const ICONE: Record<Marcador["tipo"], string> = { loja: "🏪", cliente: "🏠", moto: "🛵" };

function html(m: Marcador) {
  const cor = m.cor ?? (m.tipo === "loja" ? "#1a1a1a" : m.tipo === "cliente" ? "#ffffff" : "#E8590C");
  const texto = m.tipo === "cliente" ? "#1a1a1a" : "#fff";
  return `<div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-50%)">
    <div style="display:grid;place-items:center;width:${m.tipo === "moto" ? 40 : 34}px;height:${m.tipo === "moto" ? 40 : 34}px;border-radius:999px;background:${cor};color:${texto};font-size:${m.tipo === "moto" ? 20 : 17}px;box-shadow:0 4px 14px rgba(0,0,0,.25);border:3px solid #fff">${ICONE[m.tipo]}</div>
    <div style="margin-top:3px;padding:1px 7px;border-radius:999px;background:#fff;color:#1a1a1a;font:600 11px/1.5 system-ui;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.2)">${m.rotulo.replace(/</g, "&lt;")}</div>
  </div>`;
}

/**
 * Mapa (OpenStreetMap + Leaflet). Os marcadores andam suavemente quando a posição muda.
 * `ajustar` muda quando o conjunto de pontos muda de verdade, para não ficar pulando o zoom.
 */
export function Mapa({ marcadores, linhas = [], className = "", ajustar }: { marcadores: Marcador[]; linhas?: [Ponto, Ponto, string?][]; className?: string; ajustar?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const lib = useRef<typeof L | null>(null);
  const camadas = useRef(new Map<string, L.Marker>());
  const tracos = useRef<L.Polyline[]>([]);

  // cria o mapa
  useEffect(() => {
    let vivo = true;
    import("leaflet").then((Lf) => {
      if (!vivo || !caixa.current || mapa.current) return;
      lib.current = Lf;
      mapa.current = Lf.map(caixa.current, { zoomControl: true, attributionControl: true }).setView([-23.56, -46.65], 13);
      Lf.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(mapa.current);
      desenhar(true);
    });
    return () => {
      vivo = false;
      mapa.current?.remove();
      mapa.current = null;
      camadas.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const desenhar = (enquadrar: boolean) => {
    const Lf = lib.current;
    const m = mapa.current;
    if (!Lf || !m) return;
    const vistos = new Set<string>();
    for (const mk of marcadores) {
      vistos.add(mk.id);
      const icone = Lf.divIcon({ html: html(mk), className: mk.tipo === "moto" ? "moto-suave" : "", iconSize: [0, 0] });
      const atual = camadas.current.get(mk.id);
      if (atual) {
        atual.setLatLng([mk.ponto.lat, mk.ponto.lng]);
        atual.setIcon(icone);
      } else {
        const novo = Lf.marker([mk.ponto.lat, mk.ponto.lng], { icon: icone, zIndexOffset: mk.tipo === "moto" ? 1000 : 0 }).addTo(m);
        if (mk.ao_clicar) novo.on("click", mk.ao_clicar);
        camadas.current.set(mk.id, novo);
      }
    }
    for (const [id, mk] of camadas.current) if (!vistos.has(id)) { mk.remove(); camadas.current.delete(id); }

    tracos.current.forEach((t) => t.remove());
    tracos.current = linhas.map(([a, b, cor]) =>
      Lf.polyline([[a.lat, a.lng], [b.lat, b.lng]], { color: cor ?? "#1a1a1a", weight: 3, opacity: 0.5, dashArray: "6 8" }).addTo(m),
    );

    if (enquadrar && marcadores.length) {
      const b = Lf.latLngBounds(marcadores.map((x) => [x.ponto.lat, x.ponto.lng] as [number, number]));
      m.fitBounds(b, { padding: [60, 60], maxZoom: 16 });
    }
  };

  useEffect(() => desenhar(false), [marcadores, linhas]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => desenhar(true), [ajustar]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={caixa} className={`z-0 overflow-hidden ${className}`} role="img" aria-label="Mapa das entregas" />;
}

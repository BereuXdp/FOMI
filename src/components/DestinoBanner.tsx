"use client";

import { ArrowDownToLine, ArrowUpToLine, Ban, LayoutList, Link2, Utensils } from "lucide-react";
import { useState } from "react";
import { estiloInput } from "@/components/ui";
import type { Banner, Categoria, Produto } from "@/lib/tipos";

type Tipo = "nada" | "site" | "prato" | "categoria";
const TIPOS = [["site", "Um link", Link2], ["prato", "Um prato", Utensils], ["categoria", "Uma categoria", LayoutList], ["nada", "Nada", Ban]] as const;

const tipoDe = (l: string): Tipo => (!l ? "nada" : l.startsWith("prato:") ? "prato" : l.startsWith("categoria:") ? "categoria" : "site");
/** Aceita "www.site.com" e completa com https:// */
const completar = (v: string) => { const t = v.trim(); return !t || /^https?:\/\//i.test(t) ? t : `https://${t}`; };
export const linkRuim = (l = "") => tipoDe(l) === "site" && !/^https?:\/\/[^\s/.]+\.[^\s]+$/i.test(l);

const pilula = (ligada: boolean) => `flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold ${ligada ? "border-tinta bg-tinta text-white" : "border-linha bg-white"}`;

/** Em que parte do cardápio o banner aparece. */
export function LugarBanner({ lugar, mudar }: { lugar: Banner["lugar"]; mudar: (l: Banner["lugar"]) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">Onde aparece no cardápio</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!lugar} onClick={() => mudar(undefined)} className={pilula(!lugar)}><ArrowUpToLine className="size-4" /> No início</button>
        <button type="button" aria-pressed={lugar === "fim"} onClick={() => mudar("fim")} className={pilula(lugar === "fim")}><ArrowDownToLine className="size-4" /> No final</button>
      </div>
    </div>
  );
}

/** Para onde o banner leva quando o cliente toca. */
export function DestinoBanner({ link = "", mudar, categorias, produtos }: { link?: string; mudar: (link: string) => void; categorias: Categoria[]; produtos: Produto[] }) {
  const [tipo, setTipo] = useState<Tipo>(tipoDe(link));
  const [texto, setTexto] = useState(tipoDe(link) === "site" ? link : "");
  const trocar = (t: Tipo) => { setTipo(t); mudar(t === "site" ? completar(texto) : ""); };
  const opcoes = tipo === "prato" ? produtos : categorias;
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">Quando o cliente tocar, abre</p>
      <div className="flex flex-wrap gap-2">
        {TIPOS.map(([t, nome, Icone]) => (
          <button key={t} type="button" aria-pressed={tipo === t} onClick={() => tipo !== t && trocar(t)} className={pilula(tipo === t)}>
            <Icone className="size-4" /> {nome}
          </button>
        ))}
      </div>
      {tipo === "site" && (
        <>
          <input inputMode="url" aria-label="Link do banner" className={`${estiloInput} mt-2`} value={texto} placeholder="Cole o link: site, Instagram, WhatsApp, iFood…" onChange={(e) => { setTexto(e.target.value); mudar(completar(e.target.value)); }} />
          {linkRuim(link) && <p className="mt-1.5 text-sm font-semibold text-red-600">Esse link está incompleto. Exemplo: instagram.com/sualoja</p>}
        </>
      )}
      {(tipo === "prato" || tipo === "categoria") && (
        <select aria-label={tipo === "prato" ? "Qual prato" : "Qual categoria"} className={`${estiloInput} mt-2`} value={link} onChange={(e) => mudar(e.target.value)}>
          <option value="">{tipo === "prato" ? "Escolha o prato" : "Escolha a categoria"}</option>
          {opcoes.map((o) => <option key={o.id} value={`${tipo}:${o.id}`}>{o.nome}</option>)}
        </select>
      )}
    </div>
  );
}

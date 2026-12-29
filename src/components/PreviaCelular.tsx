"use client";

import { Monitor, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Categoria, Loja, Produto } from "@/lib/tipos";

/** O que a prévia mostra no lugar do que está salvo (o que não vier fica como está no servidor). */
export type DadosPrevia = { loja: Loja; categorias?: Categoria[]; produtos?: Produto[] };

/**
 * O cardápio de verdade num iframe, atualizado na hora: o painel manda os dados por mensagem
 * (o cardápio avisa "fomi-previa-pronta" quando carrega e recebe "fomi-previa").
 */
export function PreviaCelular({ dados, className = "" }: { dados: DadosPrevia; className?: string }) {
  const [tela, setTela] = useState<"celular" | "pc">("celular");
  const previa = useRef<HTMLIFrameElement>(null);
  const atual = useRef(dados);
  atual.current = dados;
  const mandar = () => previa.current?.contentWindow?.postMessage({ tipo: "fomi-previa", ...atual.current }, location.origin);
  useEffect(mandar, [dados]);

  // banner novo ou que mudou de lugar: a prévia rola até ele (scrollTo só no iframe, para não mexer no painel)
  const banners = dados.loja.banners;
  const antes = useRef(banners);
  useEffect(() => {
    const mudou = banners?.find((b) => { const a = antes.current?.find((x) => x.id === b.id); return !a || a.lugar !== b.lugar; });
    antes.current = banners;
    if (!mudou) return;
    setTimeout(() => {
      const w = previa.current?.contentWindow;
      const el = w?.document.querySelector(`[data-banners="${mudou.lugar ?? "inicio"}"]`);
      if (w && el) w.scrollTo({ top: el.getBoundingClientRect().top + w.scrollY - w.innerHeight / 3, behavior: "smooth" });
    }, 300);
  }, [banners]);
  useEffect(() => {
    const pronta = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.tipo === "fomi-previa-pronta") mandar(); };
    addEventListener("message", pronta);
    return () => removeEventListener("message", pronta);
  }, []);

  return (
    <div className={className}>
      <div className="mb-3 flex justify-center gap-2">
        <button onClick={() => setTela("celular")} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${tela === "celular" ? "bg-tinta text-white" : "bg-white"}`}><Smartphone className="size-4" /> Celular</button>
        <button onClick={() => setTela("pc")} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${tela === "pc" ? "bg-tinta text-white" : "bg-white"}`}><Monitor className="size-4" /> Computador</button>
      </div>
      <div className={`mx-auto overflow-hidden border-8 border-tinta bg-white shadow-xl ${tela === "celular" ? "h-[720px] max-h-[calc(100%-3rem)] w-[375px] max-w-full rounded-[2.5rem]" : "h-[600px] w-full rounded-2xl"}`}>
        <iframe ref={previa} src={`/loja/${dados.loja.slug}`} title="Prévia do cardápio" className="size-full" />
      </div>
    </div>
  );
}

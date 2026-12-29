"use client";

import { Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type Pedido = { titulo: string; texto?: string; valor?: string; campo: boolean; perigo?: boolean; botao: string; podeVazio?: boolean };

/**
 * Substitui prompt() e confirm() do navegador (que alguns navegadores e apps bloqueiam).
 * const { perguntar, confirmar, dialogo } = useDialogo(); ... {dialogo}
 */
export function useDialogo() {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [valor, setValor] = useState("");
  const resolver = useRef<(v: string | null) => void>(() => {});

  const abrir = useCallback((p: Pedido) => {
    setPedido(p);
    setValor(p.valor ?? "");
    return new Promise<string | null>((ok) => { resolver.current = ok; });
  }, []);
  const fechar = useCallback((v: string | null) => { setPedido(null); resolver.current(v); }, []);

  /** `podeVazio`: dá para salvar em branco (volta ""); cancelar continua voltando null. */
  const perguntar = (titulo: string, valorInicial = "", botao = "Salvar", podeVazio = false) =>
    abrir({ titulo, valor: valorInicial, campo: true, botao, podeVazio }).then((v) => (v !== null && (podeVazio || v.trim()) ? v.trim() : null));
  const confirmar = (titulo: string, texto?: string, botao = "Confirmar", perigo = true) =>
    abrir({ titulo, texto, campo: false, botao, perigo }).then((v) => v !== null);

  const dialogo = (
    <Folha aberta={!!pedido} fechar={() => fechar(null)} titulo={pedido?.titulo} largura="max-w-md">
      {pedido && (
        <form className="space-y-4 px-5 py-5" onSubmit={(e) => { e.preventDefault(); if (!pedido.campo || pedido.podeVazio || valor.trim()) fechar(valor); }}>
          {pedido.texto && <p className="text-suave">{pedido.texto}</p>}
          {pedido.campo && <input autoFocus className={estiloInput} value={valor} onChange={(e) => setValor(e.target.value)} />}
          <div className="flex gap-2">
            <button type="button" onClick={() => fechar(null)} className="flex-1 rounded-2xl border border-linha py-3 font-semibold">Cancelar</button>
            <button
              disabled={pedido.campo && !pedido.podeVazio && !valor.trim()}
              className={`flex-1 rounded-2xl py-3 font-bold text-white disabled:opacity-40 ${pedido.perigo ? "bg-red-600" : "bg-tinta"}`}
            >
              {pedido.botao}
            </button>
          </div>
        </form>
      )}
    </Folha>
  );
  return { perguntar, confirmar, dialogo };
}

/** Painel que sobe de baixo no celular e vira janela central no computador. */
export function Folha({
  aberta, fechar, children, titulo, largura = "max-w-lg", fora = "",
}: { aberta: boolean; fechar: () => void; children: React.ReactNode; titulo?: string; largura?: string; /** classes de quem segura a janela, para tirar ela do meio */ fora?: string }) {
  useEffect(() => {
    if (!aberta) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [aberta, fechar]);

  if (!aberta) return null;
  return (
    <div className={`fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6 ${fora}`} role="dialog" aria-modal>
      <div className="anim-aparecer absolute inset-0 bg-black/45" onClick={fechar} />
      <div className={`anim-subir relative flex max-h-[92dvh] w-full ${largura} flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl`}>
        {titulo && (
          <div className="flex items-center justify-between border-b border-linha px-5 py-4">
            <h2 className="text-lg font-bold">{titulo}</h2>
            <BotaoFechar onClick={fechar} />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function BotaoFechar({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button onClick={onClick} aria-label="Fechar" className={`grid size-9 place-items-center rounded-full bg-fundo hover:bg-linha ${className}`}>
      <X className="size-5" />
    </button>
  );
}

export function Contador({ valor, mudar, min = 0, pequeno }: { valor: number; mudar: (v: number) => void; min?: number; pequeno?: boolean }) {
  const t = pequeno ? "size-7" : "size-9";
  return (
    <div className="flex items-center gap-1 rounded-full border border-linha bg-white p-0.5">
      <button aria-label="Diminuir" disabled={valor <= min} onClick={() => mudar(valor - 1)} className={`grid ${t} place-items-center rounded-full text-cor disabled:text-linha`}>
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <span className="min-w-5 text-center text-sm font-bold tabular-nums">{valor}</span>
      <button aria-label="Aumentar" onClick={() => mudar(valor + 1)} className={`grid ${t} place-items-center rounded-full text-cor`}>
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

export function Avatar({ nome, cor, tamanho = "size-8" }: { nome: string; cor: string; tamanho?: string }) {
  return (
    <span title={nome} className={`grid ${tamanho} shrink-0 place-items-center rounded-full text-xs font-bold text-white ring-2 ring-white`} style={{ background: cor }}>
      {nome.trim().slice(0, 1).toUpperCase() || "?"}
    </span>
  );
}

export function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{rotulo}</span>
      {children}
    </label>
  );
}

export const estiloInput =
  "w-full rounded-xl border border-linha bg-white px-3.5 py-3 text-base outline-none focus:border-cor focus:ring-4 focus:ring-black/5";

"use client";

import { ArrowUp, Check, ChefHat, Plus, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Foto } from "@/components/Foto";
import { type Fluxo, type Resposta, SUGESTOES_INICIAIS, responder, sobrePrato } from "@/lib/assistente";
import { brl } from "@/lib/formato";
import type { Categoria, Loja, Produto } from "@/lib/tipos";

type Mensagem = { id: number; de: "loja" | "eu" } & Resposta;

type Props = {
  aberto: boolean;
  fechar: () => void;
  loja: Loja;
  produtos: Produto[];
  categorias: Categoria[];
  /** prato vindo do botão "Dúvida" */
  sobre?: Produto | null;
  verPrato: (p: Produto) => void;
  /** sem isso o cardápio é só para ver */
  adicionar?: (p: Produto) => "adicionado" | "abrir";
};

let seq = 0;

export function Assistente({ aberto, fechar, loja, produtos, categorias, sobre, verPrato, adicionar }: Props) {
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [fluxo, setFluxo] = useState<Fluxo>(null);
  const [digitando, setDigitando] = useState(false);
  const [ultimo, setUltimo] = useState<Produto | undefined>();
  const [colocado, setColocado] = useState<string | null>(null);
  const colocar = (p: Produto) => {
    if (adicionar?.(p) === "adicionado") { setColocado(p.id); setTimeout(() => setColocado(null), 1500); }
  };
  const fim = useRef<HTMLDivElement>(null);

  const falar = (r: Resposta) => {
    setDigitando(true);
    // pequena pausa para parecer conversa, sem atrasar demais
    setTimeout(() => {
      setDigitando(false);
      setMsgs((m) => [...m, { id: ++seq, de: "loja", ...r }]);
    }, 450);
  };

  // primeira mensagem ou pergunta sobre um prato
  useEffect(() => {
    if (!aberto) return;
    if (sobre) {
      setMsgs((m) => [...m, { id: ++seq, de: "eu", texto: `Tenho uma dúvida sobre ${sobre.nome}` }]);
      setUltimo(sobre);
      setFluxo(null);
      falar(sobrePrato(sobre, categorias));
    } else if (!msgs.length) {
      setMsgs([{ id: ++seq, de: "loja", texto: `Oi! Sou o assistente do ${loja.nome}. Posso recomendar um prato ou tirar suas dúvidas.`, opcoes: SUGESTOES_INICIAIS }]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, sobre]);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, digitando]);

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [aberto, fechar]);

  const enviar = async (t: string) => {
    const v = t.trim();
    if (!v || digitando) return;
    setTexto("");
    const eu: Mensagem = { id: ++seq, de: "eu", texto: v };
    setMsgs((m) => [...m, eu]);
    // primeiro a IA (entende "quero algo sem leite"); se ela não responder, o assistente simples daqui
    setDigitando(true);
    const ia = await fetch(`/api/lojas/${encodeURIComponent(loja.slug)}/assistente`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversa: [...msgs, eu].map(({ de, texto }) => ({ de, texto })) }),
    }).then((r) => (r.ok ? r.json() : null), () => null) as { texto: string; produtos: string[]; opcoes: string[] } | null;
    setDigitando(false);
    if (ia) {
      const ps = ia.produtos.map((id) => produtos.find((p) => p.id === id)).filter((p): p is Produto => !!p);
      if (ps.length === 1) setUltimo(ps[0]);
      setMsgs((m) => [...m, { id: ++seq, de: "loja", texto: ia.texto, produtos: ps, opcoes: ia.opcoes }]);
      return;
    }
    const r = responder(v, { loja, produtos, categorias }, fluxo, ultimo);
    setFluxo(r.fluxo);
    if (r.resposta.produtos?.length === 1) setUltimo(r.resposta.produtos[0]);
    falar(r.resposta);
  };

  if (!aberto) return null;
  const ultimaDaLoja = [...msgs].reverse().find((m) => m.de === "loja");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal aria-label="Assistente">
      <div className="anim-aparecer absolute inset-0 bg-black/45" onClick={fechar} />
      <div className="anim-subir relative flex h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-fundo shadow-2xl sm:h-[720px] sm:rounded-3xl">
        {/* Cabeçalho */}
        <div className="flex items-center gap-3 border-b border-linha bg-white px-4 py-3">
          <span className="bg-cor grid size-10 place-items-center rounded-full text-white"><ChefHat className="size-5" /></span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-bold">Assistente</p>
            <p className="truncate text-xs text-suave">{loja.nome} · responde na hora</p>
          </div>
          <button onClick={fechar} aria-label="Fechar" className="grid size-9 place-items-center rounded-full hover:bg-fundo"><X className="size-5" /></button>
        </div>

        {/* Conversa */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
          {msgs.map((m) => (
            <Fragment key={m.id}>
              {m.texto && (
                <div className={`flex ${m.de === "eu" ? "justify-end" : ""}`}>
                  <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.de === "eu" ? "bg-cor rounded-br-md text-white" : "rounded-bl-md bg-white"}`}>
                    <Negrito t={m.texto} />
                  </p>
                </div>
              )}
              {m.produtos && m.produtos.length > 0 && (
                <div className="sem-barra -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
                  {m.produtos.map((p) => (
                    <div key={p.id} className="w-44 shrink-0 snap-start overflow-hidden rounded-2xl bg-white shadow-sm">
                      <button onClick={() => verPrato(p)} className="block w-full text-left">
                        <Foto src={p.foto} emoji={p.emoji} alt={p.nome} className="h-28 w-full" />
                        <div className="px-3 pt-2.5">
                          <p className="line-clamp-1 text-sm font-bold">{p.nome}</p>
                          <p className="text-sm font-bold tabular-nums text-suave">{brl(p.preco)}{p.serve > 1 ? ` · serve ${p.serve}` : ""}</p>
                        </div>
                      </button>
                      {adicionar ? <div className="p-2.5">
                        <button onClick={() => colocar(p)} className="bg-cor flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-sm font-bold text-white">
                          {colocado === p.id ? <><Check className="size-4" /> Na sacola</> : <><Plus className="size-4" /> Adicionar</>}
                        </button>
                      </div> : <div className="pb-3" />}
                    </div>
                  ))}
                </div>
              )}
            </Fragment>
          ))}
          {digitando && (
            <div className="flex w-16 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white py-3.5" aria-label="Digitando">
              {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-suave" style={{ animationDelay: `${i * 120}ms` }} />)}
            </div>
          )}
          <div ref={fim} />
        </div>

        {/* Respostas rápidas da última mensagem */}
        {!digitando && ultimaDaLoja?.opcoes && (
          <div className="sem-barra flex gap-2 overflow-x-auto px-4 pb-2">
            {ultimaDaLoja.opcoes.map((o) => (
              <button key={o} onClick={() => enviar(o)} className="border-cor text-cor shrink-0 rounded-full border bg-white px-3.5 py-2 text-sm font-semibold">
                {o}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); enviar(texto); }} className="flex gap-2 border-t border-linha bg-white p-3">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Pergunte qualquer coisa..."
            aria-label="Sua pergunta"
            className="flex-1 rounded-full bg-fundo px-4 py-3 text-sm outline-none"
          />
          <button aria-label="Enviar" disabled={!texto.trim()} className="bg-cor grid size-11 shrink-0 place-items-center rounded-full text-white disabled:opacity-40">
            <ArrowUp className="size-5" />
          </button>
        </form>
      </div>
    </div>
  );
}

/** Mostra **texto** em negrito. */
function Negrito({ t }: { t: string }) {
  return <>{t.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p))}</>;
}

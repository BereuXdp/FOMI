"use client";

import { ChevronUp, Heart, MessageCircle, Plus, Share2, ShoppingBag, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { brl, naCategoria } from "@/lib/formato";
import { NomeEtiqueta } from "@/lib/etiquetas";
import type { Categoria, Produto } from "@/lib/tipos";

const CHAVE_FAV = "cardapio-favoritos-v1";

/** Pratos curtidos pelo cliente, guardados no navegador dele. */
export function useFavoritos() {
  const [favs, setFavs] = useState<string[]>([]);
  useEffect(() => {
    try { setFavs(JSON.parse(localStorage.getItem(CHAVE_FAV) ?? "[]")); } catch {}
  }, []);
  const alternar = useCallback((id: string) => {
    setFavs((f) => {
      const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
      localStorage.setItem(CHAVE_FAV, JSON.stringify(n));
      return n;
    });
  }, []);
  return { favs, alternar };
}

/** Link direto para um prato (abre o cardápio já nele). */
export function linkDoPrato(id: string) {
  const u = new URL(location.href);
  u.searchParams.delete("grupo");
  u.searchParams.set("prato", id);
  return u.toString();
}

type Props = {
  aberta: boolean;
  fechar: () => void;
  produtos: Produto[];
  categorias: Categoria[];
  inicio?: string;
  favs: string[];
  curtir: (id: string) => void;
  /** sem isso o cardápio é só para ver */
  adicionar?: (p: Produto) => "adicionado" | "abrir";
  linkWhats?: (p: Produto) => string;
  perguntar: (p: Produto) => void;
  qtd: number;
  total: number;
  abrirSacola: () => void;
};

export function Reels({ aberta, fechar, produtos, categorias, inicio, favs, curtir, adicionar, linkWhats, perguntar, qtd, total, abrirSacola }: Props) {
  const lista = produtos.filter((p) => p.disponivel);
  const trilho = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLElement | null)[]>([]);
  const [atual, setAtual] = useState(0);
  const [mexeu, setMexeu] = useState(false);
  const [aviso, setAviso] = useState("");

  // trava a página de trás, Esc fecha, setas trocam de prato
  useEffect(() => {
    if (!aberta) return;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        ir(atualRef.current + (e.key === "ArrowDown" ? 1 : -1));
      }
    };
    document.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", tecla);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta, fechar]);

  const inicial = useRef(0);
  const atualRef = useRef(0);
  atualRef.current = atual;
  const ir = (i: number) => slides.current[Math.max(0, Math.min(lista.length - 1, i))]?.scrollIntoView({ behavior: "smooth" });

  // abre já no prato escolhido
  useEffect(() => {
    if (!aberta) return;
    setMexeu(false);
    const i = Math.max(0, lista.findIndex((p) => p.id === inicio));
    inicial.current = i;
    setAtual(i);
    requestAnimationFrame(() => slides.current[i]?.scrollIntoView({ behavior: "instant" as ScrollBehavior }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta, inicio]);

  // descobre qual prato está na tela
  useEffect(() => {
    if (!aberta) return;
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          const i = Number((e.target as HTMLElement).dataset.i);
          setAtual(i);
          if (i !== inicial.current) setMexeu(true);
        }
      }),
      { root: trilho.current, threshold: 0.6 },
    );
    slides.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [aberta, lista.length]);

  const avisar = (t: string) => { setAviso(t); setTimeout(() => setAviso(""), 1600); };

  const compartilhar = async (p: Produto) => {
    const url = linkDoPrato(p.id);
    try {
      if (navigator.share) await navigator.share({ title: p.nome, text: `${p.nome} · ${brl(p.preco)}`, url });
      else { await navigator.clipboard.writeText(url); avisar("Link copiado"); }
    } catch {}
  };

  if (!aberta) return null;
  const catAtual = lista[atual]?.categoriaId;
  const pularPara = (catId: string) => ir(lista.findIndex((p) => naCategoria(p, catId)));

  return (
    <div className="anim-aparecer fixed inset-0 z-50 bg-black text-white" role="dialog" aria-modal aria-label="Pratos em tela cheia">
      {/* Topo: fechar, categorias, sacola */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 to-transparent pb-8 pt-3">
        <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-2 px-3">
          <button onClick={fechar} aria-label="Fechar" className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur">
            <X className="size-5" />
          </button>
          <nav className="sem-barra flex flex-1 gap-1.5 overflow-x-auto">
            {categorias.filter((c) => lista.some((p) => naCategoria(p, c.id))).map((c) => (
              <button
                key={c.id}
                onClick={() => pularPara(c.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${catAtual === c.id ? "bg-white text-[#1a1a1a]" : "bg-white/15 backdrop-blur"}`}
              >
                {c.nome}
              </button>
            ))}
          </nav>
          {qtd > 0 && (
            <button onClick={abrirSacola} aria-label={`Ver sacola: ${qtd} itens, ${brl(total)}`} className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur">
              <ShoppingBag className="size-5" />
              <span className="bg-cor absolute -right-1 -top-1 grid size-5 place-items-center rounded-full text-[11px] font-extrabold">{qtd}</span>
            </button>
          )}
        </div>
      </div>

      {/* Trilho vertical */}
      <div ref={trilho} className="sem-barra h-dvh snap-y snap-mandatory overflow-y-auto overscroll-contain">
        {lista.map((p, i) => {
          const fav = favs.includes(p.id);
          const cat = categorias.find((c) => c.id === p.categoriaId);
          return (
            <section
              key={p.id}
              data-i={i}
              ref={(el) => { slides.current[i] = el; }}
              className="relative mx-auto h-dvh max-w-md snap-start snap-always overflow-hidden"
              aria-label={`${p.nome}, ${brl(p.preco)}`}
            >
              {p.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.foto.replace(/w=\d+/, "w=1000")}
                  alt=""
                  loading={Math.abs(i - atual) <= 1 ? "eager" : "lazy"}
                  className={`absolute inset-0 size-full object-cover ${i === atual ? "reels-zoom" : ""}`}
                />
              ) : (
                <div className="bg-cor absolute inset-0 grid place-items-center text-[120px]">{p.emoji}</div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />

              {/* Ações do lado */}
              <div className="absolute bottom-40 right-3 flex flex-col items-center gap-5">
                <Acao rotulo={fav ? "Curtido" : "Curtir"} onClick={() => curtir(p.id)} ativo={fav}>
                  <Heart className={`size-6 ${fav ? "fill-[#ff3d57] text-[#ff3d57]" : ""}`} />
                </Acao>
                <Acao rotulo="Dúvida" onClick={() => perguntar(p)}>
                  <MessageCircle className="size-6" />
                </Acao>
                <Acao rotulo="Enviar" onClick={() => compartilhar(p)}>
                  <Share2 className="size-6" />
                </Acao>
              </div>

              {/* Informações */}
              <div className="absolute inset-x-0 bottom-0 space-y-2.5 px-4 pb-6 pr-20">
                {cat && <p className="text-xs font-bold uppercase tracking-wider text-white/70">{cat.nome}</p>}
                <h2 className="text-3xl font-extrabold leading-tight">{p.nome}</h2>
                <p className="line-clamp-3 text-sm text-white/80">{p.descricao}</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <span key={t} className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold backdrop-blur"><NomeEtiqueta id={t} /></span>
                  ))}
                  {p.serve > 1 && <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold backdrop-blur">Serve {p.serve}</span>}
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <p className="flex flex-col leading-tight">
                    {p.precoAntigo && <span className="text-xs text-white/60 line-through">{brl(p.precoAntigo)}</span>}
                    <span className="text-2xl font-extrabold tabular-nums">{brl(p.preco)}</span>
                  </p>
                  {adicionar ? (
                    <button
                      onClick={() => { if (adicionar(p) === "adicionado") avisar(`${p.nome} na sacola`); }}
                      className="bg-cor ml-auto flex items-center gap-2 rounded-full px-5 py-3 font-bold shadow-lg active:scale-[.97]"
                    >
                      <Plus className="size-5" /> Adicionar
                    </button>
                  ) : linkWhats ? (
                    <a href={linkWhats(p)} target="_blank" rel="noreferrer" className="ml-auto flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 font-bold shadow-lg">
                      <MessageCircle className="size-5" /> Pedir no WhatsApp
                    </a>
                  ) : null}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Dica de deslizar, some quando a pessoa mexe */}
      {!mexeu && lista.length > 1 && (
        <div className="reels-dica pointer-events-none absolute inset-x-0 bottom-[42%] flex flex-col items-center text-sm font-bold text-white/90">
          <ChevronUp className="size-6" /> Deslize para o próximo
        </div>
      )}

      {/* Posição */}
      <p className="pointer-events-none absolute right-4 top-16 rounded-full bg-black/40 px-2.5 py-1 text-xs font-bold tabular-nums backdrop-blur">
        {atual + 1}/{lista.length}
      </p>

      {aviso && (
        <div role="status" className="anim-aparecer absolute left-1/2 top-20 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#1a1a1a] shadow-xl">
          {aviso}
        </div>
      )}
    </div>
  );
}

function Acao({ rotulo, onClick, children, ativo }: { rotulo: string; onClick: () => void; children: React.ReactNode; ativo?: boolean }) {
  return (
    <button onClick={onClick} aria-pressed={ativo} className="flex flex-col items-center gap-1 text-[11px] font-bold">
      <span className="grid size-12 place-items-center rounded-full bg-white/15 backdrop-blur transition-transform active:scale-90">{children}</span>
      {rotulo}
    </button>
  );
}

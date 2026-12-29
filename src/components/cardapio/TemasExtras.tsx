"use client";

import { ChevronRight, Clock, MapPin, MessageCircle, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FomiLogo } from "@/components/Logo";
import { AvisoCategoria } from "./Extras";
import { ROTULO_TAG, brl, mostra, naCategoria } from "@/lib/formato";
import { abertaAgora } from "@/lib/horario";
import type { Categoria, Loja, Produto } from "@/lib/tipos";

type Props = {
  loja: Loja;
  categorias: Categoria[];
  /** já filtrados pela busca */
  produtos: Produto[];
  busca: string;
  setBusca: (t: string) => void;
  abrir: (p: Produto) => void;
  pro: boolean;
  mesa?: number;
  /** banners e botão de informações */
  extras?: React.ReactNode;
  /** banners e propaganda do fim da página */
  fim?: React.ReactNode;
};

/** Texto branco ou escuro em cima da cor da loja, o que der mais contraste. */
function textoSobre(hex: string) {
  const h = hex.replace("#", "");
  if (h.length < 6) return "#ffffff";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? "#1a1a1a" : "#ffffff";
}

/** O que os três temas têm em comum: seções, categoria na tela, rolar até ela. */
function useSecoes({ loja, categorias, produtos }: Pick<Props, "loja" | "categorias" | "produtos">) {
  const secoes = categorias.map((c) => ({ c, itens: produtos.filter((p) => naCategoria(p, c.id)) })).filter((s) => s.itens.length);
  const [ativa, setAtiva] = useState<string>();
  const refs = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    const obs = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAtiva(e.target.getAttribute("data-cat") ?? undefined)), { rootMargin: "-120px 0px -60% 0px" });
    Object.values(refs.current).forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [produtos, categorias]);
  const abas = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = abas.current;
    const aba = nav?.querySelector<HTMLElement>(`[data-aba="${ativa}"]`);
    // rola só a barra: scrollIntoView aqui interrompia a página no meio do caminho
    if (nav && aba) nav.scrollTo({ left: nav.scrollLeft + aba.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - aba.offsetWidth) / 2 });
  }, [ativa]);
  const ir = (id: string) => refs.current[id]?.scrollIntoView({ behavior: "smooth" });
  const marcar = (id: string) => (el: HTMLElement | null) => { refs.current[id] = el; };
  const etiqueta = (t: string) => ROTULO_TAG[t as keyof typeof ROTULO_TAG] ?? loja.etiquetas?.find((e) => e.id === t)?.nome;
  const aberta = abertaAgora(loja);
  const statusLoja = aberta ? "Aberto agora" : loja.abreEm ? `Fechado · abre ${loja.abreEm}` : "Fechado agora";
  const mostrarStatus = mostra(loja, "horario") || !aberta;
  return { secoes, ativa, abas, ir, marcar, etiqueta, aberta, statusLoja, mostrarStatus };
}

/** Busca, igual nos três temas (só muda a moldura). */
function Busca({ busca, setBusca, className, style }: { busca: string; setBusca: (t: string) => void; className: string; style?: React.CSSProperties }) {
  return (
    <label className="relative block">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 opacity-50" />
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no cardápio" aria-label="Buscar no cardápio" className={`w-full py-2.5 pl-10 pr-4 text-sm outline-none ${className}`} style={style} />
    </label>
  );
}

/** Endereço, horário, contato, "Sou o dono" e o selo do Fomi. */
function Rodape({ loja, pro, className = "", suave }: { loja: Loja; pro: boolean; className?: string; suave: string }) {
  const whats = mostra(loja, "whatsapp") && loja.whatsapp;
  const blocos = [
    mostra(loja, "endereco") && loja.endereco && ["Endereço", loja.endereco],
    mostra(loja, "horario") && loja.horario && ["Horário", loja.horario],
  ].filter(Boolean) as [string, string][];
  return (
    <footer className={className}>
      {(blocos.length > 0 || whats) && (
        <div className="grid gap-6 sm:grid-cols-3">
          {blocos.map(([t, v]) => (
            <div key={t}>
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-widest" style={{ color: suave }}>{t}</h3>
              <p className="whitespace-pre-line text-sm">{v}</p>
            </div>
          ))}
          {whats && (
            <div>
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-widest" style={{ color: suave }}>Contato</h3>
              <a href={`https://wa.me/${loja.whatsapp}`} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-2">WhatsApp</a>
            </div>
          )}
        </div>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-xs" style={{ color: suave }}>
        <Link href="/painel" className="underline">Sou o dono</Link>
        {!pro && (
          <Link href="/" className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-[#1a1a1a] ring-1 ring-black/10">
            Feito com <FomiLogo tamanho={18} /> · crie o seu grátis
          </Link>
        )}
      </div>
    </footer>
  );
}

const Vazio = ({ busca, className = "" }: { busca: string; className?: string }) => (
  <p className={`py-20 text-center ${className}`}>
    <strong className="mb-2 block text-2xl">{busca ? "Nada por aqui" : "Cardápio em preparo"}</strong>
    {busca ? `Nenhum prato com “${busca}”.` : "Volte daqui a pouco."}
  </p>
);

/* ------------------------------------------------------------------ Minimalista */

/** Tema Minimalista: branco, muito respiro, lista limpa com a foto pequena à direita. */
export function Minimal({ loja, categorias, produtos, busca, setBusca, abrir, pro, mesa, extras, fim }: Props) {
  const { secoes, ativa, abas, ir, marcar, etiqueta, aberta, statusLoja, mostrarStatus } = useSecoes({ loja, categorias, produtos });
  const titulo = { fontFamily: "var(--fonte-titulo, var(--f-moderna))" };
  return (
    <div className="min-h-dvh bg-white text-[#111]" style={{ fontFamily: "var(--f-moderna), system-ui, sans-serif" }}>
      <header className="mx-auto max-w-2xl px-5 pt-6">
        {loja.capa && <img src={loja.capa} alt="" className="mb-6 h-40 w-full rounded-2xl object-cover sm:h-52" />}
        <div className="flex items-center gap-4">
          {loja.logo && <img src={loja.logo} alt="" className="size-14 rounded-full object-cover ring-1 ring-black/10" />}
          <div className="min-w-0">
            {mesa && <p className="text-xs font-semibold uppercase tracking-widest text-cor">Mesa {mesa}</p>}
            <h1 className="text-3xl font-semibold tracking-tight" style={titulo}>{loja.nome}</h1>
          </div>
        </div>
        {loja.descricao && <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-neutral-500">{loja.descricao}</p>}
        {mostrarStatus && (
          <p className={`mt-3 flex items-center gap-2 text-sm font-medium ${aberta ? "text-green-700" : "text-red-600"}`}>
            <span className="size-1.5 rounded-full bg-current" />{statusLoja}
          </p>
        )}
      </header>

      {extras && <div className="mx-auto max-w-2xl px-5 pt-6 empty:hidden">{extras}</div>}

      <div className="sticky top-0 z-30 mt-6 border-b border-neutral-200 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-2xl px-5">
          <nav ref={abas} aria-label="Categorias do cardápio" className="-mx-5 flex gap-6 overflow-x-auto px-5 [scrollbar-width:none]">
            {secoes.map(({ c }) => (
              <button key={c.id} data-aba={c.id} onClick={() => ir(c.id)} aria-current={ativa === c.id || undefined} className={`flex-none border-b-2 py-3.5 text-sm font-medium transition-colors ${ativa === c.id ? "border-cor text-[#111]" : "border-transparent text-neutral-400 hover:text-neutral-700"}`}>
                {c.nome}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-5">
        {loja.recursos.busca && <div className="pt-5"><Busca busca={busca} setBusca={setBusca} className="rounded-xl bg-neutral-100 focus:ring-2 focus:ring-[color:var(--cor)]" /></div>}
        {secoes.map(({ c, itens }) => (
          <section key={c.id} data-cat={c.id} ref={marcar(c.id)} className="scroll-mt-16 pt-10">
            <h2 className="text-xs font-semibold uppercase tracking-[.18em] text-neutral-400">{c.nome}</h2>
            <AvisoCategoria c={c} className="mt-2" />
            <ul className="mt-2 divide-y divide-neutral-100">
              {itens.map((p) => {
                const tags = p.tags.map(etiqueta).filter(Boolean);
                return (
                  <li key={p.id}>
                    <button onClick={() => abrir(p)} className={`flex w-full items-center gap-4 py-4 text-left transition-opacity hover:opacity-70 ${p.disponivel ? "" : "opacity-50"}`}>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold" style={titulo}>{p.nome}</span>
                        {p.descricao && <span className="mt-0.5 line-clamp-2 block text-sm text-neutral-500">{p.descricao}</span>}
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm">
                          {p.precoAntigo ? <s className="text-neutral-400">{brl(p.precoAntigo)}</s> : null}
                          <b className="font-semibold tabular-nums">{brl(p.preco)}</b>
                          {(!p.disponivel || tags.length > 0) && <span className="text-xs text-neutral-400">· {[!p.disponivel && "Esgotado", ...tags].filter(Boolean).join(" · ")}</span>}
                        </span>
                      </span>
                      {p.foto && <img src={p.foto} alt="" className="size-20 flex-none rounded-xl object-cover" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!secoes.length && <Vazio busca={busca} className="text-neutral-500" />}
      </main>

      {fim}
      <Rodape loja={loja} pro={pro} suave="#a3a3a3" className="mx-auto mt-14 max-w-2xl border-t border-neutral-200 px-5 py-10" />
    </div>
  );
}

/* ------------------------------------------------------------------ Noturno */

const CREME_N = "#fbefe3";
const OURO = "#F5C46B";
const FUNDO_N = "color-mix(in srgb, var(--cor) 38%, #140b0b)";
const CARTAO_N = "color-mix(in srgb, var(--cor) 26%, #241818)";
const LINHA_N = "rgba(251,239,227,.14)";

/** Tema Noturno: fundo escuro na cor da loja, pratos em cartões com foto redonda e o bloco "Sobre a casa". */
export function Noturno({ loja, categorias, produtos, busca, setBusca, abrir, pro, mesa, extras, fim }: Props) {
  const { secoes, ativa, abas, ir, marcar, etiqueta, aberta, statusLoja, mostrarStatus } = useSecoes({ loja, categorias, produtos });
  const serif = { fontFamily: "var(--fonte-titulo, var(--f-classica)), Georgia, serif" };
  const whats = mostra(loja, "whatsapp") && loja.whatsapp;
  const sobre = [
    mostra(loja, "endereco") && loja.endereco && { icone: MapPin, t: "Nosso endereço", v: loja.endereco, href: `https://www.google.com/maps/search/${encodeURIComponent(loja.endereco)}` },
    mostra(loja, "horario") && loja.horario && { icone: Clock, t: "Horário", v: loja.horario.split("\n")[0] },
    whats && { icone: MessageCircle, t: "Fale no WhatsApp", v: "Tire dúvidas e reserve", href: `https://wa.me/${loja.whatsapp}` },
  ].filter(Boolean) as { icone: React.ElementType; t: string; v: string; href?: string }[];

  return (
    <div className="min-h-dvh" style={{ background: FUNDO_N, color: CREME_N, fontFamily: "var(--f-moderna), system-ui, sans-serif" }}>
      <header className="relative overflow-hidden px-5 pb-8 pt-10 text-center">
        {loja.capa && <img src={loja.capa} alt="" className="absolute inset-0 size-full object-cover opacity-20" />}
        <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 0%, ${FUNDO_N} 95%)` }} />
        <div className="relative mx-auto max-w-xl">
          {loja.logo && <img src={loja.logo} alt="" className="mx-auto mb-4 size-20 rounded-full object-cover" style={{ boxShadow: `0 0 0 3px ${OURO}` }} />}
          {mesa && <p className="mb-2 text-xs font-bold uppercase tracking-[.25em]" style={{ color: OURO }}>Mesa {mesa}</p>}
          <h1 className="text-5xl font-semibold leading-none" style={serif}>{loja.nome}</h1>
          {loja.descricao && <p className="mx-auto mt-3 max-w-[44ch] text-[15px] opacity-75">{loja.descricao}</p>}
          {mostrarStatus && (
            <span className="mt-5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest" style={{ background: "rgba(0,0,0,.25)", border: `1px solid ${LINHA_N}` }}>
              <span className={`size-1.5 rounded-full ${aberta ? "bg-green-400" : "bg-red-400"}`} />{statusLoja}
            </span>
          )}
        </div>
      </header>

      {extras && <div className="mx-auto max-w-xl px-5 pb-6 empty:hidden">{extras}</div>}

      <div className="sticky top-0 z-30 backdrop-blur" style={{ background: `color-mix(in srgb, ${FUNDO_N} 92%, transparent)`, borderBottom: `1px solid ${LINHA_N}` }}>
        <nav ref={abas} aria-label="Categorias do cardápio" className="mx-auto flex max-w-xl gap-2 overflow-x-auto px-5 py-3 [scrollbar-width:none]">
          {secoes.map(({ c }) => (
            <button key={c.id} data-aba={c.id} onClick={() => ir(c.id)} aria-current={ativa === c.id || undefined}
              className="flex-none rounded-full px-4 py-1.5 text-sm font-semibold transition-colors"
              style={ativa === c.id ? { background: OURO, color: "#2a1a10" } : { border: `1px solid ${LINHA_N}`, color: "rgba(251,239,227,.75)" }}>
              {c.nome}
            </button>
          ))}
        </nav>
      </div>

      <main className="mx-auto max-w-xl px-5">
        {loja.recursos.busca && <div className="pt-5"><Busca busca={busca} setBusca={setBusca} className="rounded-full placeholder:text-[rgba(251,239,227,.5)]" style={{ background: CARTAO_N, border: `1px solid ${LINHA_N}`, color: CREME_N }} /></div>}
        {secoes.map(({ c, itens }) => (
          <section key={c.id} data-cat={c.id} ref={marcar(c.id)} className="scroll-mt-16 pt-10">
            <h2 className="text-center text-3xl font-semibold" style={serif}>{c.nome}</h2>
            <p className="mt-1 text-center text-xs uppercase tracking-[.2em] opacity-50">{itens.length} {itens.length === 1 ? "opção" : "opções"}</p>
            <AvisoCategoria c={c} className="mx-auto mt-3 max-w-[44ch] text-center" />
            <div className="mt-5 grid gap-3">
              {itens.map((p) => {
                const tags = p.tags.map(etiqueta).filter(Boolean);
                return (
                  <button key={p.id} onClick={() => abrir(p)} className={`flex items-center gap-4 rounded-2xl p-3 pl-4 text-left transition-transform active:scale-[.98] ${p.disponivel ? "" : "opacity-50"}`} style={{ background: CARTAO_N, border: `1px solid ${LINHA_N}` }}>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{p.nome}</span>
                      {p.descricao && <span className="mt-0.5 line-clamp-2 block text-[13px] opacity-65">{p.descricao}</span>}
                      {(!p.disponivel || tags.length > 0) && <span className="mt-1 block text-[11px] font-bold uppercase tracking-wider" style={{ color: OURO }}>{[!p.disponivel && "Esgotado", ...tags].filter(Boolean).join(" · ")}</span>}
                      <span className="mt-1.5 flex items-baseline gap-2">
                        <b className="font-bold tabular-nums" style={{ color: OURO }}>{brl(p.preco)}</b>
                        {p.precoAntigo ? <s className="text-xs opacity-45">{brl(p.precoAntigo)}</s> : null}
                      </span>
                    </span>
                    <span className="grid size-[72px] flex-none place-items-center overflow-hidden rounded-full text-3xl" style={{ background: "rgba(0,0,0,.25)", boxShadow: `0 0 0 2px ${LINHA_N}` }}>
                      {p.foto ? <img src={p.foto} alt="" className="size-full object-cover" /> : p.emoji}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {!secoes.length && <Vazio busca={busca} className="opacity-75" />}

        {sobre.length > 0 && (
          <section className="pt-12">
            <h2 className="text-center text-2xl font-semibold" style={serif}>Sobre a casa</h2>
            <div className="mt-4 grid gap-2.5">
              {sobre.map(({ icone: I, t, v, href }) => {
                const dentro = (
                  <>
                    <span className="grid size-10 flex-none place-items-center rounded-full" style={{ background: OURO, color: "#2a1a10" }}><I className="size-5" /></span>
                    <span className="min-w-0 flex-1"><b className="block text-sm">{t}</b><span className="block truncate text-[13px] opacity-65">{v}</span></span>
                    {href && <ChevronRight className="size-4 opacity-60" />}
                  </>
                );
                const cls = "flex items-center gap-3 rounded-2xl p-3 text-left";
                const st = { background: CARTAO_N, border: `1px solid ${LINHA_N}` };
                return href
                  ? <a key={t} href={href} target="_blank" rel="noreferrer" className={cls} style={st}>{dentro}</a>
                  : <div key={t} className={cls} style={st}>{dentro}</div>;
              })}
            </div>
          </section>
        )}
      </main>

      {fim}
      <footer className="mx-auto mt-12 flex max-w-xl flex-wrap items-center justify-between gap-4 px-5 pb-10 pt-6 text-xs" style={{ borderTop: `1px solid ${LINHA_N}`, color: "rgba(251,239,227,.55)" }}>
        <Link href="/painel" className="underline">Sou o dono</Link>
        {!pro && (
          <Link href="/" className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-[#1a1a1a]">
            Feito com <FomiLogo tamanho={18} /> · crie o seu grátis
          </Link>
        )}
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ Bistrô */

const PAPEL = "#F6F0E4";
const SEPIA = "#2b2118";

/** Tema Bistrô: papel creme, letra serifada e tudo centralizado, como cardápio de café e bistrô. */
export function Bistro({ loja, categorias, produtos, busca, setBusca, abrir, pro, mesa, extras, fim }: Props) {
  const { secoes, ativa, abas, ir, marcar, etiqueta, aberta, statusLoja, mostrarStatus } = useSecoes({ loja, categorias, produtos });
  const serif = { fontFamily: "var(--fonte-titulo, var(--f-classica)), Georgia, serif" };
  const Enfeite = () => (
    <span aria-hidden className="flex items-center justify-center gap-3 text-cor">
      <span className="h-px w-12 bg-current opacity-60" />✦<span className="h-px w-12 bg-current opacity-60" />
    </span>
  );
  return (
    <div className="min-h-dvh" style={{ background: PAPEL, color: SEPIA }}>
      <header className="mx-auto max-w-3xl px-6 pb-8 pt-12 text-center">
        {loja.logo && <img src={loja.logo} alt="" className="mx-auto mb-5 size-20 rounded-full object-cover" />}
        <p className="text-xs font-semibold uppercase tracking-[.3em] text-cor">{mesa ? `Mesa ${mesa}` : "Cardápio"}</p>
        <h1 className="mt-3 text-5xl italic leading-none sm:text-6xl" style={serif}>{loja.nome}</h1>
        {loja.descricao && <p className="mx-auto mt-4 max-w-[46ch] italic opacity-75" style={serif}>{loja.descricao}</p>}
        <div className="mt-6"><Enfeite /></div>
        {mostrarStatus && (
          <p className={`mt-4 text-xs font-semibold uppercase tracking-[.2em] ${aberta ? "text-green-800" : "text-red-700"}`}>{statusLoja}</p>
        )}
        {loja.capa && <img src={loja.capa} alt="" className="mt-8 aspect-[16/7] w-full rounded-[999px_999px_24px_24px] object-cover" />}
      </header>

      {extras && <div className="mx-auto max-w-3xl px-6 pb-8 empty:hidden">{extras}</div>}

      <div className="sticky top-0 z-30 border-y" style={{ background: `color-mix(in srgb, ${PAPEL} 94%, transparent)`, borderColor: "rgba(43,33,24,.15)", backdropFilter: "blur(8px)" }}>
        <nav ref={abas} aria-label="Categorias do cardápio" className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-6 py-2.5 [scrollbar-width:none] sm:justify-center">
          {secoes.map(({ c }, i) => (
            <span key={c.id} className="flex flex-none items-center gap-1">
              {i > 0 && <span aria-hidden className="opacity-30">·</span>}
              <button data-aba={c.id} onClick={() => ir(c.id)} aria-current={ativa === c.id || undefined} className={`rounded-full px-3 py-1 text-[15px] italic transition-colors ${ativa === c.id ? "text-cor" : "opacity-60 hover:opacity-100"}`} style={serif}>
                {c.nome}
              </button>
            </span>
          ))}
        </nav>
      </div>

      <main className="mx-auto max-w-3xl px-6">
        {loja.recursos.busca && <div className="mx-auto max-w-sm pt-6"><Busca busca={busca} setBusca={setBusca} className="rounded-full bg-white/60 ring-1 ring-[rgba(43,33,24,.18)] focus:ring-[color:var(--cor)]" /></div>}
        {secoes.map(({ c, itens }) => (
          <section key={c.id} data-cat={c.id} ref={marcar(c.id)} className="scroll-mt-16 pt-14">
            <h2 className="text-center text-4xl" style={serif}>{c.nome}</h2>
            <div className="mt-3"><Enfeite /></div>
            <AvisoCategoria c={c} className="mx-auto mt-4 max-w-[44ch] text-center" />
            <div className={`mt-8 grid gap-x-12 gap-y-6 ${itens.length > 3 ? "md:grid-cols-2" : ""}`}>
              {itens.map((p) => {
                const tags = p.tags.map(etiqueta).filter(Boolean);
                return (
                  <button key={p.id} onClick={() => abrir(p)} className={`flex items-start gap-3 text-left transition-opacity hover:opacity-70 ${p.disponivel ? "" : "opacity-45"}`}>
                    {p.foto && <img src={p.foto} alt="" className="mt-0.5 size-14 flex-none rounded-full object-cover" />}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="text-xl leading-tight" style={serif}>{p.nome}</span>
                        <span aria-hidden className="min-w-4 flex-1 -translate-y-1 border-b border-dotted" style={{ borderColor: "rgba(43,33,24,.35)" }} />
                        <span className="flex-none tabular-nums">
                          {p.precoAntigo ? <s className="mr-1.5 text-xs opacity-50">{brl(p.precoAntigo)}</s> : null}
                          <b className="font-semibold">{brl(p.preco)}</b>
                        </span>
                      </span>
                      {p.descricao && <span className="mt-1 block text-sm italic opacity-70" style={serif}>{p.descricao}</span>}
                      {(!p.disponivel || tags.length > 0) && <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[.14em] text-cor">{[!p.disponivel && "Esgotado", ...tags].filter(Boolean).join(" · ")}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {!secoes.length && <Vazio busca={busca} className="italic" />}
      </main>

      {fim}
      <Rodape loja={loja} pro={pro} suave="rgba(43,33,24,.55)" className="mx-auto mt-16 max-w-3xl border-t px-6 py-10 [border-color:rgba(43,33,24,.15)]" />
    </div>
  );
}

/* ------------------------------------------------------------------ Vitrine */

/** Tema Vitrine: a foto é o cartão. Um prato em destaque abre cada categoria e os outros vêm em duas colunas. */
export function Vitrine({ loja, categorias, produtos, busca, setBusca, abrir, pro, mesa, extras, fim }: Props) {
  const { secoes, ativa, abas, ir, marcar, etiqueta, aberta, statusLoja, mostrarStatus } = useSecoes({ loja, categorias, produtos });
  const titulo = { fontFamily: "var(--fonte-titulo, var(--f-moderna))" };
  return (
    <div className="min-h-dvh bg-[#fff] text-[#161616]" style={{ fontFamily: "var(--f-moderna), system-ui, sans-serif" }}>
      <header className="relative flex min-h-64 flex-col justify-end overflow-hidden text-[#fff] sm:min-h-80" style={{ background: "color-mix(in srgb, var(--cor) 60%, #161616)" }}>
        {loja.capa && <img src={loja.capa} alt="" className="absolute inset-0 size-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/5" />
        <div className="relative mx-auto w-full max-w-3xl px-5 pb-6 pt-24">
          {mesa && <p className="mb-1 text-sm font-semibold">Mesa {mesa}</p>}
          <div className="flex items-center gap-3">
            {loja.logo && <img src={loja.logo} alt="" className="size-14 flex-none rounded-2xl object-cover" />}
            <h1 className="text-balance text-4xl font-extrabold leading-none tracking-tight" style={titulo}>{loja.nome}</h1>
          </div>
          {loja.descricao && <p className="mt-2.5 max-w-[48ch] text-[15px] leading-snug text-white/90">{loja.descricao}</p>}
          {mostrarStatus && <p className="mt-3 flex items-center gap-2 text-sm font-semibold"><span className={`size-2 rounded-full ${aberta ? "bg-green-400" : "bg-red-400"}`} />{statusLoja}</p>}
        </div>
      </header>

      {extras && <div className="mx-auto max-w-3xl px-4 pt-4 empty:hidden">{extras}</div>}

      <div className="sticky top-0 z-30 mt-2 bg-[#fff]">
        <nav ref={abas} aria-label="Categorias do cardápio" className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-4 py-2.5 [scrollbar-width:none]">
          {secoes.map(({ c }) => (
            <button key={c.id} data-aba={c.id} onClick={() => ir(c.id)} aria-current={ativa === c.id || undefined}
              className="flex-none rounded-xl px-3.5 py-2 text-sm font-bold transition-colors"
              style={ativa === c.id ? { background: "var(--cor)", color: textoSobre(loja.cor) } : { color: "#5c5c5c" }}>
              {c.nome}
            </button>
          ))}
        </nav>
      </div>

      <main className="mx-auto max-w-3xl px-4">
        {loja.recursos.busca && <div className="pt-2"><Busca busca={busca} setBusca={setBusca} className="rounded-xl bg-[#f1f1f1] focus:ring-2 focus:ring-[color:var(--cor)]" /></div>}
        {secoes.map(({ c, itens }) => (
          <section key={c.id} data-cat={c.id} ref={marcar(c.id)} className="scroll-mt-14 pt-7">
            <h2 className="text-2xl font-extrabold tracking-tight" style={titulo}>{c.nome}</h2>
            <AvisoCategoria c={c} className="mt-1" />
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {itens.map((p, i) => {
                // o primeiro ocupa a linha toda; com número par, o último também, para não sobrar buraco
                const larga = itens.length !== 2 && (i === 0 || (itens.length % 2 === 0 && i === itens.length - 1));
                const tag = !p.disponivel ? "Esgotado" : p.tags.map(etiqueta).find(Boolean);
                return (
                  <button key={p.id} onClick={() => abrir(p)} className={`group relative flex flex-col justify-end overflow-hidden rounded-2xl text-left text-[#fff] transition-transform active:scale-[.98] ${larga ? "col-span-2 aspect-[16/10] sm:aspect-[5/2]" : "aspect-[4/5] sm:aspect-[4/3]"}`} style={{ background: "color-mix(in srgb, var(--cor) 55%, #161616)" }}>
                    {p.foto
                      ? <img src={p.foto} alt="" loading="lazy" className={`absolute inset-0 size-full object-cover ${p.disponivel ? "" : "grayscale"}`} />
                      : <span aria-hidden className={larga ? "absolute right-5 top-4 text-6xl" : "absolute inset-0 grid place-items-center pb-14 text-6xl"}>{p.emoji}</span>}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 via-45% to-transparent" />
                    {tag && <span className="absolute left-2.5 top-2.5 max-w-[80%] truncate rounded-lg bg-black/65 px-2 py-1 text-xs font-semibold">{tag}</span>}
                    <span className={`relative block w-full ${larga ? "p-4" : "p-3"}`}>
                      <span className={`line-clamp-2 block font-bold leading-tight ${larga ? "text-xl" : "text-[15px]"}`} style={titulo}>{p.nome}</span>
                      {larga && p.descricao && <span className="mt-1 line-clamp-1 block text-sm text-white/85">{p.descricao}</span>}
                      <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[15px]">
                        <b className="font-bold tabular-nums">{brl(p.preco)}</b>
                        {p.precoAntigo ? <s className="text-sm text-white/75">{brl(p.precoAntigo)}</s> : null}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {!secoes.length && <Vazio busca={busca} className="text-[#5c5c5c]" />}
      </main>

      {fim}
      <Rodape loja={loja} pro={pro} suave="#6b6b6b" className="mx-auto mt-12 max-w-3xl border-t border-black/10 px-5 py-10" />
    </div>
  );
}

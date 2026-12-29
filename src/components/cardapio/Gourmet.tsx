"use client";

import { MessageCircle, Search } from "lucide-react";
import localFont from "next/font/local";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FomiLogo } from "@/components/Logo";
import { AvisoCategoria } from "./Extras";
import { ROTULO_TAG, brl, mostra, naCategoria } from "@/lib/formato";
import { abertaAgora } from "@/lib/horario";
import type { Categoria, Loja, Produto } from "@/lib/tipos";

// a serifada (Fraunces) já vem do layout, como --f-classica
const sans = localFont({ src: "../../fontes/figtree.woff2", weight: "300 900", variable: "--g-sans" });

// as cores vêm da loja (paleta e fundo) como variáveis CSS; veja varsGourmet
const TINTA = "var(--g-escura)";
const VERDE = "var(--g-marca)";
const PAPEL = "var(--g-papel)";
const CREME = "#fffdf4";
const PEDRA = "#dcd8c8";
const GENGIBRE = "var(--g-destaque)";
const LINHA = "var(--g-linha)";

/** Paletas prontas do Gourmet: [nome, cor escura, cor de destaque]. A primeira é a padrão. */
export const PALETAS_GOURMET: [string, string, string][] = [
  ["Floresta", "#032b1a", "#d6c6a3"],
  ["Vinho", "#3b0d17", "#e3c08d"],
  ["Noite", "#0d1b2a", "#c9a86a"],
  ["Preto e ouro", "#111111", "#c8a24a"],
  ["Terracota", "#5a2414", "#f0c9a0"],
  ["Oliva", "#2f3517", "#e4d6a7"],
];
export const paletaGourmet = (loja: Loja) => loja.paleta ?? { escura: PALETAS_GOURMET[0][1], destaque: PALETAS_GOURMET[0][2] };

const FONTE_TITULO = { classica: "var(--f-classica)", moderna: "var(--f-moderna)", arredondada: "var(--f-arredondada)" } as const;

/** Paleta, fundo das seções e fonte dos títulos viram variáveis CSS (o fundo escuro inverte o papel). */
function varsGourmet(loja: Loja) {
  const { escura, destaque } = paletaGourmet(loja);
  const escuro = loja.tema.fundo === "escuro";
  return {
    "--g-escura": escura,
    "--g-destaque": destaque,
    "--g-papel": escuro ? escura : loja.tema.fundo === "claro" ? "#ffffff" : "#fffdf4",
    "--g-texto": escuro ? CREME : escura,
    "--g-marca": escuro ? destaque : escura,
    "--g-sobre-marca": escuro ? escura : CREME,
    "--g-suave": escuro ? "#c9c6b8" : "#555554",
    "--g-linha": escuro ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.14)",
    "--g-linha-forte": escuro ? "rgba(255,255,255,.3)" : "rgba(0,0,0,.28)",
    "--g-campo": escuro ? "rgba(255,255,255,.06)" : "#fffefa",
    // a fonte da marca (escolhida ou enviada) vence a do tema; TemaLoja carrega e põe em --fonte-titulo
    "--g-serif": loja.fonte ? "var(--fonte-titulo)" : FONTE_TITULO[loja.tema.fonte] ?? FONTE_TITULO.classica,
  } as React.CSSProperties;
}

/** "Massas artesanais" → Massas <em>artesanais</em>, como no cardápio impresso. */
function Titulo({ nome }: { nome: string }) {
  const [primeira, ...resto] = nome.split(" ");
  return <>{primeira}{resto.length > 0 && <> <em className="normal-case italic tracking-[-.02em]">{resto.join(" ")}</em></>}</>;
}

/** R$ 58,00 → 58 ; R$ 34,90 → 34,90 (o "R$" vem pequeno ao lado) */
const precoCurto = (v: number) => brl(v).replace(/^R\$\s?/, "").replace(/,00$/, "");

const Sobrancelha = ({ children, claro = false }: { children: React.ReactNode; claro?: boolean }) => (
  <span className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[.18em]" style={{ color: claro ? VERDE : GENGIBRE }}>
    <span className="h-px w-7 bg-current" />{children}
  </span>
);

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

/** Tema Gourmet: cardápio de restaurante, com letras finas, preços pontilhados e uma foto por seção. */
export function Gourmet({ loja, categorias, produtos, busca, setBusca, abrir, pro, mesa, extras, fim }: Props) {
  const secoes = categorias.map((c) => ({ c, itens: produtos.filter((p) => naCategoria(p, c.id)) })).filter((s) => s.itens.length);
  const fotoDe = (itens: Produto[]) => itens.find((p) => p.foto);
  const atalhos = busca ? [] : secoes.filter((s) => fotoDe(s.itens));
  const aberta = abertaAgora(loja);
  const etiqueta = (t: string) => ROTULO_TAG[t as keyof typeof ROTULO_TAG] ?? loja.etiquetas?.find((e) => e.id === t)?.nome;

  // aba da categoria que está na tela
  const [ativa, setAtiva] = useState<string>();
  const refs = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    const obs = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAtiva(e.target.getAttribute("data-cat") ?? undefined)), { rootMargin: "-140px 0px -60% 0px" });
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
  // a barra do topo fica sólida quando a página desce
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const ver = () => setRolou(scrollY > 40);
    ver();
    addEventListener("scroll", ver, { passive: true });
    return () => removeEventListener("scroll", ver);
  }, []);

  const infos = [
    mostra(loja, "tempoEntrega") && loja.tempoEntrega && ["Tempo de entrega", loja.tempoEntrega],
    mostra(loja, "taxaEntrega") && ["Taxa de entrega", loja.taxaEntrega ? brl(loja.taxaEntrega) : "Grátis"],
    mostra(loja, "pedidoMinimo") && loja.pedidoMinimo > 0 && ["Pedido mínimo", brl(loja.pedidoMinimo)],
  ].filter(Boolean) as [string, string][];
  const whats = mostra(loja, "whatsapp") && loja.whatsapp;

  return (
    <div className={`${sans.variable} antialiased`} style={{ ...varsGourmet(loja), fontFamily: "var(--g-sans)", background: TINTA, color: CREME }}>
      {/* barra do topo: logo no canto esquerdo, como no site do restaurante */}
      <header
        className="fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color] duration-500"
        style={rolou ? { background: "color-mix(in srgb, var(--g-escura) 92%, transparent)", backdropFilter: "blur(10px)", borderColor: "rgba(255,255,255,.14)" } : { borderColor: "transparent" }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 sm:px-10">
          {loja.logo
            ? <img src={loja.logo} alt={loja.nome} className="h-11 w-auto max-w-[190px] object-contain object-left" />
            : <span className="truncate text-xl font-light uppercase tracking-[-.01em]" style={{ fontFamily: "var(--g-serif)" }}>{loja.nome}</span>}
          {whats && (
            <a href={`https://wa.me/${loja.whatsapp}`} target="_blank" rel="noreferrer" className="flex-none rounded-sm border border-current px-4 py-2 text-[11px] font-semibold uppercase tracking-[.16em] transition hover:bg-white/10">
              Fale conosco
            </a>
          )}
        </div>
      </header>

      {/* topo */}
      <section className="relative flex min-h-[62vh] items-end overflow-hidden">
        {loja.capa && <img src={loja.capa} alt="" className="absolute inset-0 size-full object-cover" />}
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(18,18,18,.7) 0%, rgba(18,18,18,.55) 45%, rgba(18,18,18,.92) 100%)" }} />
        <div className="relative mx-auto w-full max-w-6xl px-6 pb-12 pt-24 sm:px-10">
          <Sobrancelha>{mesa ? `Mesa ${mesa}` : "Cardápio"}</Sobrancelha>
          <h1 className="mt-4 text-[clamp(52px,12vw,150px)] font-light uppercase leading-[.82] tracking-[-.04em]" style={{ fontFamily: "var(--g-serif)" }}>{loja.nome}</h1>
          {loja.descricao && <p className="mt-6 max-w-[40ch]" style={{ color: PEDRA }}>{loja.descricao}</p>}
          {(mostra(loja, "horario") || !aberta) && (
            <p className="mt-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em]" style={{ color: aberta ? GENGIBRE : "#f0a8a0" }}>
              <span className="size-1.5 rounded-full bg-current" />
              {aberta ? "Aberto agora" : loja.abreEm ? `Fechado · abre ${loja.abreEm}` : "Fechado agora"}
            </p>
          )}
        </div>
      </section>

      {extras && <div className="mx-auto max-w-3xl px-6 pb-10 pt-8 empty:hidden sm:px-10">{extras}</div>}

      {/* atalhos com foto */}
      {atalhos.length > 1 && (
        <section className="border-b border-white/15">
          <div className="mx-auto max-w-6xl py-10">
            <div className="px-6 sm:px-10"><Sobrancelha>O que tem hoje</Sobrancelha></div>
            <div className="mt-6 flex snap-x gap-5 overflow-x-auto px-6 [scrollbar-width:none] sm:px-10">
              {atalhos.map((s, i) => (
                <button key={s.c.id} onClick={() => ir(s.c.id)} className="group flex w-32 flex-none snap-start flex-col items-center gap-1 text-center">
                  <span className="mb-2 aspect-square w-full overflow-hidden rounded-full border border-white/15 p-1.5 transition group-hover:border-[color:var(--g-destaque)]">
                    <img src={fotoDe(s.itens)!.foto} alt="" className="size-full rounded-full object-cover transition duration-700 group-hover:scale-110" />
                  </span>
                  <span className="text-[11px] font-semibold tracking-[.16em]" style={{ color: GENGIBRE }}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="line-clamp-2 w-full break-words text-base leading-tight [hyphens:auto]" lang="pt-BR" style={{ fontFamily: "var(--g-serif)" }}>{s.c.nome}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* abas e busca */}
      <div className="sticky top-16 z-30 border-b" style={{ background: PAPEL, color: "var(--g-texto)", borderColor: LINHA }}>
        <div className="mx-auto flex max-w-6xl flex-col gap-0 px-6 sm:flex-row sm:items-center sm:gap-6 sm:px-10">
          <nav ref={abas} aria-label="Categorias do cardápio" className="-mx-6 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-6 py-3 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {secoes.map(({ c }) => (
              <button
                key={c.id}
                data-aba={c.id}
                onClick={() => ir(c.id)}
                className="flex-none rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[.08em] transition"
                style={ativa === c.id ? { background: VERDE, borderColor: VERDE, color: "var(--g-sobre-marca)" } : { borderColor: LINHA, color: "var(--g-suave)" }}
              >
                {c.nome}
              </button>
            ))}
          </nav>
          {loja.recursos.busca && (
            <label className="relative mb-3 block sm:mb-0 sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#7b7b7a]" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar no cardápio"
                aria-label="Buscar no cardápio"
                className="w-full rounded-full border bg-[color:var(--g-campo)] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[color:var(--g-marca)]"
                style={{ borderColor: LINHA }}
              />
            </label>
          )}
        </div>
      </div>

      {/* seções */}
      <div style={{ background: PAPEL, color: "var(--g-texto)" }}>
        {secoes.map(({ c, itens }, i) => {
          const foto = busca ? undefined : fotoDe(itens);
          return (
            <section key={c.id} id={`cat-${c.id}`} data-cat={c.id} ref={(el) => { refs.current[c.id] = el; }} className="scroll-mt-36 border-b" style={{ borderColor: LINHA }}>
              <div className={`mx-auto max-w-6xl px-6 py-14 sm:px-10 sm:py-20 ${foto ? `lg:grid lg:items-start lg:gap-16 ${i % 2 ? "lg:grid-cols-[380px_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_380px]"}` : ""}`}>
                {foto && (
                  <figure className={`mb-10 lg:sticky lg:top-24 lg:mb-0 ${i % 2 ? "" : "lg:order-last"}`}>
                    <img src={foto.foto} alt={foto.nome} className={`aspect-[16/10] w-full object-cover lg:aspect-[4/5] ${loja.tema.cantos === "reto" ? "" : "rounded-2xl"}`} />
                    <figcaption className="pt-3 text-[11px] font-semibold uppercase tracking-[.14em] text-[#7b7b7a]">Na foto: <b style={{ color: VERDE }}>{foto.nome}</b></figcaption>
                  </figure>
                )}
                <div>
                  <h2 className="mb-8 text-[clamp(40px,6vw,80px)] font-light uppercase leading-[.9] tracking-[-.03em]" style={{ fontFamily: "var(--g-serif)", color: VERDE }}>
                    <Titulo nome={c.nome} />
                  </h2>
                  <AvisoCategoria c={c} className="-mt-4 mb-8 max-w-[62ch]" />
                  <div className={foto ? "" : "grid gap-x-16 md:grid-cols-2"}>
                    {itens.map((p) => {
                      const tags = p.tags.map(etiqueta).filter(Boolean);
                      return (
                        <button key={p.id} onClick={() => abrir(p)} className={`block w-full border-b border-dashed py-[18px] text-left transition hover:opacity-80 ${p.disponivel ? "" : "opacity-50"}`} style={{ borderColor: LINHA }}>
                          <span className="flex items-baseline gap-2.5">
                            <span className="text-[22px] leading-tight sm:text-2xl" style={{ fontFamily: "var(--g-serif)" }}>{p.nome}</span>
                            <span aria-hidden className="min-w-5 flex-1 -translate-y-[5px] border-b border-dotted" style={{ borderColor: "var(--g-linha-forte)" }} />
                            <span className="flex-none text-right tabular-nums">
                              {p.precoAntigo ? <s className="mr-2 text-xs text-[#7b7b7a]">{precoCurto(p.precoAntigo)}</s> : null}
                              <small className="mr-0.5 text-[11px] font-medium text-[#7b7b7a]">R$</small>
                              <b className="font-semibold" style={{ color: VERDE }}>{precoCurto(p.preco)}</b>
                            </span>
                          </span>
                          {p.descricao && <span className="mt-1.5 block max-w-[62ch] text-sm leading-relaxed text-[color:var(--g-suave)]">{p.descricao}</span>}
                          {(tags.length > 0 || !p.disponivel) && (
                            <span className="mt-1.5 block text-[11px] font-semibold uppercase tracking-[.12em]" style={{ color: VERDE }}>
                              {[!p.disponivel && "Esgotado", ...tags].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
        {!secoes.length && (
          <p className="px-6 py-20 text-center text-[color:var(--g-suave)]">
            <strong className="mb-2 block text-3xl font-normal" style={{ fontFamily: "var(--g-serif)", color: VERDE }}>{busca ? "Nada por aqui" : "Cardápio em preparo"}</strong>
            {busca ? `Nenhum prato com “${busca}”.` : "Volte daqui a pouco."}
          </p>
        )}
      </div>

      {/* rodapé */}
      {fim}
      <footer className="border-t border-white/15">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 sm:grid-cols-2 sm:px-10 lg:grid-cols-4">
          <div>
            <p className="text-3xl font-light uppercase leading-none tracking-[-.02em]" style={{ fontFamily: "var(--g-serif)" }}>{loja.nome}</p>
            {loja.descricao && <p className="mt-4 max-w-[32ch] text-sm" style={{ color: PEDRA }}>{loja.descricao}</p>}
          </div>
          {mostra(loja, "endereco") && loja.endereco && (
            <div><h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: GENGIBRE }}>Endereço</h3><p className="text-sm" style={{ color: PEDRA }}>{loja.endereco}</p></div>
          )}
          {mostra(loja, "horario") && loja.horario && (
            <div><h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: GENGIBRE }}>Horário</h3><p className="whitespace-pre-line text-sm" style={{ color: PEDRA }}>{loja.horario}</p></div>
          )}
          {(whats || infos.length > 0) && (
            <div>
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[.16em]" style={{ color: GENGIBRE }}>Contato</h3>
              {whats && <a href={`https://wa.me/${loja.whatsapp}`} target="_blank" rel="noreferrer" className="block text-sm underline-offset-2 hover:underline" style={{ color: PEDRA }}>WhatsApp</a>}
              {infos.map(([t, v]) => <p key={t} className="text-sm" style={{ color: PEDRA }}>{t}: {v}</p>)}
            </div>
          )}
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/15 px-6 py-6 text-xs text-[#7b7b7a] sm:px-10">
          <Link href="/painel" className="underline">Sou o dono</Link>
          {!pro && (
            <Link href="/" className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-[#1a1a1a]">
              Feito com <FomiLogo tamanho={18} /> · crie o seu grátis
            </Link>
          )}
        </div>
      </footer>

      {whats && (
        <a
          href={`https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(`Olá, ${loja.nome}! Vim pelo cardápio${mesa ? ` (mesa ${mesa})` : ""}.`)}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Falar com ${loja.nome} no WhatsApp`}
          className="fixed bottom-5 left-4 z-40 grid size-14 place-items-center rounded-full shadow-[0_10px_30px_rgba(0,0,0,.35)] transition hover:brightness-95"
          style={{ background: GENGIBRE, color: TINTA }}
        >
          <MessageCircle className="size-6" />
        </a>
      )}
    </div>
  );
}

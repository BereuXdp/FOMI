"use client";

import { Check, ChevronRight, Clock, Copy, CreditCard, Info, MapPin, MessageCircle, Share2, Wifi } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnuncioCardapio, useAnuncioCardapio } from "@/components/Anuncio";
import { Folha } from "@/components/ui";
import { botaoBanner, mostra } from "@/lib/formato";
import { DIAS, abertaAgora, agoraLocal } from "@/lib/horario";
import type { Banner, Categoria, Loja, Produto } from "@/lib/tipos";

const TEMPO_BANNER = 5000;

/** Carrossel de banners. Passa sozinho até o cliente mexer; com "reduzir movimento" ligado, só na mão. */
function Banners({ banners, anuncio, acaoDe }: { banners: Banner[]; anuncio?: React.ReactNode; acaoDe: (b: Banner) => { href?: string; onClick?: () => void } | null }) {
  const trilho = useRef<HTMLDivElement>(null);
  const total = banners.length + (anuncio ? 1 : 0);
  const [atual, setAtual] = useState(0);
  const [parado, setParado] = useState(false);
  const ir = (i: number) => {
    const t = trilho.current;
    t?.scrollTo({ left: i * t.clientWidth, behavior: "smooth" });
  };
  useEffect(() => {
    if (parado || total < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const relogio = setTimeout(() => ir((atual + 1) % total), TEMPO_BANNER);
    return () => clearTimeout(relogio);
  }, [atual, parado, total]);
  const foco = banners.findIndex((b) => b.foco);
  useEffect(() => {
    if (foco < 0) return;
    setParado(true);
    ir(foco);
  }, [foco]);

  return (
    <div role="region" aria-roledescription="carrossel" aria-label="Novidades da casa" className="relative overflow-hidden rounded-2xl" onPointerDown={() => setParado(true)} onFocus={() => setParado(true)}>
      <div
        ref={trilho}
        onScroll={(e) => setAtual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="sem-barra flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {banners.map((b, i) => {
          const acao = acaoDe(b);
          const img = (
            <>
              <img src={b.foto} alt={b.titulo || `Banner ${i + 1}`} className="aspect-[2/1] w-full object-cover" />
              {acao && (
                <span className="absolute bottom-3 right-3 flex max-w-[55%] items-center gap-1 rounded-full bg-white py-2 pl-4 pr-3 text-sm font-bold text-[#1a1a1a] shadow-lg">
                  <span className="truncate">{b.botao || botaoBanner(b.link!)}</span> <ChevronRight className="size-4 flex-none" />
                </span>
              )}
            </>
          );
          const cls = "relative block w-full flex-none snap-center text-left";
          if (acao?.href) return <a key={b.id} href={acao.href} target="_blank" rel="noreferrer" className={cls}>{img}</a>;
          if (acao?.onClick) return <button key={b.id} type="button" onClick={acao.onClick} className={cls}>{img}</button>;
          return <div key={b.id} className={cls}>{img}</div>;
        })}
        {anuncio}
      </div>
      {total > 1 && (
        <div className="absolute bottom-1.5 left-2.5 flex">
          {Array.from({ length: total }, (_, i) => (
            <button key={i} type="button" onClick={() => ir(i)} aria-label={`Ir para o banner ${i + 1}`} aria-current={i === atual || undefined} className="px-1 py-3">
              <span className={`block h-1.5 w-4 rounded-full shadow transition-colors ${i === atual ? "bg-white" : "bg-white/45"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** O que a loja tem para mostrar na tela de informações (respeita o que o dono escondeu). */
function dadosInfo(loja: Loja) {
  return {
    horarios: mostra(loja, "horario") && loja.horarios?.some(Boolean) ? loja.horarios : undefined,
    horario: mostra(loja, "horario") ? loja.horario : "",
    wifi: loja.wifi?.rede ? loja.wifi : undefined,
    pagamentos: loja.pagamentos?.length ? loja.pagamentos : undefined,
    endereco: mostra(loja, "endereco") ? loja.endereco : "",
    whatsapp: mostra(loja, "whatsapp") ? loja.whatsapp : "",
  };
}

function Parte({ icone: I, titulo, children }: { icone: React.ElementType; titulo: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-linha px-5 py-5 last:border-0">
      <h3 className="mb-3 flex items-center gap-2 font-bold"><I className="size-5" /> {titulo}</h3>
      {children}
    </section>
  );
}

const linkAcao = "mt-3 inline-flex items-center gap-1.5 rounded-full border border-linha px-4 py-2 text-sm font-semibold";

/** Horários, Wi-Fi, pagamentos, endereço e contato, tudo num lugar. */
function InfoLoja({ loja, aberta, fechar }: { loja: Loja; aberta: boolean; fechar: () => void }) {
  const d = dadosInfo(loja);
  const [copiou, setCopiou] = useState<"" | "senha" | "link" | "erro">("");
  const avisar = (v: typeof copiou) => { setCopiou(v); setTimeout(() => setCopiou(""), 2000); };
  const copiar = (texto: string, o: "senha" | "link") => navigator.clipboard.writeText(texto).then(() => avisar(o), () => avisar("erro"));
  const compartilhar = () => {
    const url = location.origin + location.pathname;
    if (navigator.share) navigator.share({ title: loja.nome, url }).catch(() => {});
    else copiar(url, "link");
  };
  const hoje = agoraLocal().dia;
  const abertaJa = abertaAgora(loja);

  return (
    <Folha aberta={aberta} fechar={fechar} titulo={loja.nome}>
      <div className="overflow-y-auto">
        {(d.horarios || d.horario) && (
          <Parte icone={Clock} titulo="Horários">
            <p className={`mb-2 text-sm font-bold ${abertaJa ? "text-green-700" : "text-red-600"}`}>
              {abertaJa ? "Aberto agora" : loja.abreEm ? `Fechado · abre ${loja.abreEm}` : "Fechado agora"}
            </p>
            {d.horarios ? (
              <ul className="space-y-1.5 text-sm">
                {[1, 2, 3, 4, 5, 6, 0].map((dia) => {
                  const t = d.horarios![dia];
                  return (
                    <li key={dia} className={`flex justify-between ${dia === hoje ? "font-bold" : "text-suave"}`}>
                      <span>{DIAS[dia]}{dia === hoje && " (hoje)"}</span>
                      <span className="tabular-nums">{t ? `${t.abre} às ${t.fecha}` : "Fechado"}</span>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="whitespace-pre-line text-sm">{d.horario}</p>}
          </Parte>
        )}
        {d.wifi && (
          <Parte icone={Wifi} titulo="Wi-Fi">
            <p className="text-sm"><span className="text-suave">Rede:</span> <b>{d.wifi.rede}</b></p>
            {d.wifi.senha ? (
              <>
                <p className="mt-1 text-sm"><span className="text-suave">Senha:</span> <b className="select-all break-all">{d.wifi.senha}</b></p>
                <button type="button" onClick={() => copiar(d.wifi!.senha, "senha")} className={linkAcao}>
                  {copiou === "senha" ? <><Check className="size-4" /> Senha copiada</> : <><Copy className="size-4" /> Copiar senha</>}
                </button>
              </>
            ) : <p className="mt-1 text-sm text-suave">Rede aberta, sem senha.</p>}
          </Parte>
        )}
        {d.pagamentos && (
          <Parte icone={CreditCard} titulo="Formas de pagamento">
            <ul className="flex flex-wrap gap-2">
              {d.pagamentos.map((p) => <li key={p} className="rounded-full border border-linha px-3 py-1.5 text-sm font-semibold">{p}</li>)}
            </ul>
          </Parte>
        )}
        {d.endereco && (
          <Parte icone={MapPin} titulo="Endereço">
            <p className="text-sm">{d.endereco}</p>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loja.nome}, ${d.endereco}`)}`} target="_blank" rel="noreferrer" className={linkAcao}>
              Como chegar <ChevronRight className="size-4" />
            </a>
          </Parte>
        )}
        {d.whatsapp && (
          <Parte icone={MessageCircle} titulo="Contato">
            <a href={`https://wa.me/${d.whatsapp}`} target="_blank" rel="noreferrer" className={`${linkAcao} mt-0!`}>Chamar no WhatsApp <ChevronRight className="size-4" /></a>
          </Parte>
        )}
        <div className="px-5 py-5">
          <button type="button" onClick={compartilhar} className="flex w-full items-center justify-center gap-2 rounded-full bg-tinta py-3 font-bold text-fundo">
            {copiou === "link" ? <><Check className="size-4" /> Link copiado</> : <><Share2 className="size-4" /> Compartilhar o cardápio</>}
          </button>
          <p role="status" className="mt-2 text-center text-sm text-red-600">{copiou === "erro" && "Não deu para copiar. Segure o texto para selecionar."}</p>
        </div>
      </div>
    </Folha>
  );
}

type PropsExtras = { loja: Loja; pro: boolean; categorias: Categoria[]; produtos: Produto[]; abrir: (p: Produto) => void };

const bannersDe = (loja: Loja, lugar?: "fim") => (loja.banners ?? []).filter((b) => b.foto && b.lugar === lugar);

/** O que acontece ao tocar no banner; null = só para ver. */
const acaoDoBanner = ({ categorias, produtos, abrir }: PropsExtras) => (b: Banner) => {
  if (!b.link) return null;
  if (b.link.startsWith("prato:")) {
    const p = produtos.find((x) => x.id === b.link!.slice(6));
    return p ? { onClick: () => abrir(p) } : null;
  }
  if (b.link.startsWith("categoria:")) {
    const id = b.link.slice(10);
    if (!categorias.some((c) => c.id === id)) return null;
    return { onClick: () => document.querySelector(`[data-cat="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) };
  }
  // só endereço de site: nada de javascript: vindo do que o dono digitou
  return /^https?:\/\/[^\s/.]+\.\S+$/i.test(b.link) ? { href: b.link } : null;
};

/** Depois dos pratos: os banners que o dono pôs no final e, no Grátis, a propaganda (se ela já não estiver no topo). */
export function FimCardapio(p: PropsExtras) {
  const banners = bannersDe(p.loja, "fim");
  const a = useAnuncioCardapio(!p.pro && !bannersDe(p.loja).length);
  const anuncio = a && <AnuncioCardapio a={a} loja={p.loja} onde="rodape" className={banners.length ? "" : "rounded-2xl"} />;
  if (!banners.length && !anuncio) return null;
  return (
    <div data-banners="fim" className="mx-auto w-full max-w-xl px-5 py-8">
      {banners.length ? <Banners banners={banners} acaoDe={acaoDoBanner(p)} anuncio={anuncio} /> : anuncio}
    </div>
  );
}

/** Banners do início e botão de informações: o mesmo bloco nos cinco temas, na cor do texto de cada um. */
export function Extras({ className = "", ...p }: PropsExtras & { className?: string }) {
  const { loja, pro } = p;
  const [info, setInfo] = useState(false);
  const banners = bannersDe(loja);
  const anuncio = useAnuncioCardapio(!pro && banners.length > 0);
  const d = dadosInfo(loja);
  const nomes = [(d.horarios || d.horario) && "horários", d.wifi && "Wi-Fi", d.pagamentos && "pagamento", d.endereco && "endereço"].filter(Boolean) as string[];
  const temInfo = nomes.length > 0 || !!d.whatsapp;
  if (!banners.length && !temInfo) return null;

  return (
    <div data-banners="inicio" className={`space-y-3 ${className}`}>
      {banners.length > 0 && <Banners banners={banners} acaoDe={acaoDoBanner(p)} anuncio={anuncio && <AnuncioCardapio a={anuncio} loja={loja} onde="banner" />} />}
      {temInfo && (
        <button type="button" onClick={() => setInfo(true)} className="flex w-full items-center gap-3 rounded-2xl border border-current/20 px-4 py-3 text-left transition-opacity hover:opacity-75">
          <Info className="size-5 flex-none" />
          <span className="min-w-0 flex-1">
            <b className="block text-sm">Informações da casa</b>
            {nomes.length > 0 && <span className="block truncate text-xs opacity-70">{nomes.join(", ").replace(/^./, (l) => l.toUpperCase())}</span>}
          </span>
          <ChevronRight className="size-4 flex-none opacity-60" />
        </button>
      )}
      <InfoLoja loja={loja} aberta={info} fechar={() => setInfo(false)} />
    </div>
  );
}

/** Recado da categoria, ex.: "Válido de segunda a sexta, das 11h às 14h". */
export function AvisoCategoria({ c, className = "" }: { c: Categoria; className?: string }) {
  if (!c.aviso) return null;
  return <p className={`whitespace-pre-line text-sm opacity-75 ${className}`}>{c.aviso}</p>;
}

"use client";

import {
  Armchair, BarChart3, Bike, ChevronLeft, ClipboardList, Crown, ExternalLink, FileUp, Loader2, Lock, LogOut,
  Moon, Palette, Plug, QrCode, Search, Settings, ShieldCheck, Sun, UtensilsCrossed, type LucideIcon,
} from "lucide-react";
import { usePlano } from "@/components/plano";
import { useEffect, useRef, useState } from "react";
import { useSessao } from "@/lib/sessao";
import { alternarLoja } from "@/lib/integracoes";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MARCA } from "@/lib/marca";
import { FomiNome, FomiSelo } from "@/components/Logo";
import { ConfirmarWhatsapp } from "@/components/ConfirmarWhatsapp";
import { abertaAgora } from "@/lib/horario";
import { ligarPainel, useLoja, useMontado } from "@/lib/store";
import { FUNDOS, textoSobre, usePainelEscuro, usePreferencias } from "@/lib/preferencias";

type Item = { href: string; t: string; icone: LucideIcon; pro?: boolean; externo?: boolean };

const GRUPOS: { titulo: string; itens: Item[] }[] = [
  {
    titulo: "Menu",
    itens: [
      { href: "/painel", t: "Pedidos", icone: ClipboardList, pro: true },
      { href: "/painel/dashboard", t: "Dashboard", icone: BarChart3 },
      { href: "/painel/entregas", t: "Entregas", icone: Bike, pro: true },
      { href: "/painel/cardapio", t: "Cardápio", icone: UtensilsCrossed },
      { href: "/painel/link", t: "Link e QR code", icone: QrCode },
      { href: "/painel/importar", t: "Importar", icone: FileUp },
      { href: "/painel/mesas", t: "Mesas", icone: Armchair, pro: true },
    ],
  },
  {
    titulo: "Loja",
    itens: [
      { href: "/painel/personalizar", t: "Personalizar", icone: Palette },
      { href: "/painel/integracoes", t: "Integrações", icone: Plug, pro: true },
      { href: "/painel/configuracoes", t: "Configurações", icone: Settings },
      { href: "/painel/plano", t: "Plano", icone: Crown },
    ],
  },
];


export default function Layout({ children }: { children: React.ReactNode }) {
  const caminho = usePathname();
  const montado = useMontado();
  const router = useRouter();
  const { email, nome: nomeConta, sair, carregado, carregar, whatsappOk, admin, teste } = useSessao();
  useEffect(() => { if (!carregado) carregar(); }, [carregado, carregar]);
  // painel só para quem entrou
  useEffect(() => {
    if (carregado && !email) router.replace(`/entrar?volta=${encodeURIComponent(caminho)}`);
  }, [carregado, email, caminho, router]);
  const deslogar = async () => {
    await sair();
    router.replace("/entrar?saiu=1");
  };

  // dados da loja vêm do servidor; mudanças voltam para ele sozinhas
  const logado = !!email && whatsappOk;
  const [pronto, setPronto] = useState(false);
  const [falha, setFalha] = useState("");
  useEffect(() => {
    if (!logado) return;
    return ligarPainel(() => setPronto(true), (e) => setFalha(e.message));
  }, [logado]);
  const semSalvar = useLoja((s) => s.semSalvar);

  const { loja, pedidos, integracoes } = useLoja();
  const [trocando, setTrocando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; t: string } | null>(null);
  const trocar = async () => {
    setTrocando(true);
    const r = await alternarLoja(!loja.aberta);
    setTrocando(false);
    setAviso({ ok: r.ok, t: r.texto });
    setTimeout(() => setAviso(null), 4000);
  };
  const plano = usePlano();
  const comIfood = plano.pro && integracoes.ifood.ativo && integracoes.ifood.sincronizarStatus;
  const novos = pedidos.filter((p) => p.status === "novo").length;

  // aparência do painel (Configurações → Aparência), guardada no navegador
  const pref = usePreferencias();
  const { recolhido, destaque } = pref;
  const painelEscuro = usePainelEscuro();
  const escuro = painelEscuro || pref.escuro; // menu lateral
  const setRecolhido = (v: boolean | ((r: boolean) => boolean)) => pref.mudar({ recolhido: typeof v === "function" ? v(recolhido) : v });
  // o botão Claro/Escuro do menu liga o modo escuro do painel inteiro
  const setEscuro = (v: boolean | ((e: boolean) => boolean)) => {
    const novo = typeof v === "function" ? v(painelEscuro) : v;
    pref.mudar({ modo: novo ? "escuro" : "claro", ...(novo ? {} : { escuro: false }) });
  };
  useEffect(() => {
    document.documentElement.style.fontSize = pref.textoGrande ? "112.5%" : "";
    return () => { document.documentElement.style.fontSize = ""; };
  }, [pref.textoGrande]);
  const fundo = FUNDOS[pref.fundo] ?? FUNDOS.creme;
  const varsPainel = {
    "--destaque": destaque,
    "--destaque-texto": textoSobre(destaque),
    ...(painelEscuro ? {} : { "--color-fundo": fundo.cor, "--color-linha": fundo.linha }),
  } as React.CSSProperties;

  const [busca, setBusca] = useState("");
  const buscaRef = useRef<HTMLInputElement>(null);
  const filtro = busca.trim().toLowerCase();
  const grupos = GRUPOS.map((g) => ({ ...g, itens: g.itens.filter((i) => !filtro || i.t.toLowerCase().includes(filtro)) })).filter((g) => g.itens.length);

  const ehAtivo = (href: string) => (href === "/painel" ? caminho === href : caminho.startsWith(href));
  const nome = nomeConta || (email?.split("@")[0] ?? "");

  // cores do menu nos dois temas
  const c = escuro
    ? { aside: "bg-[#232120] text-[#f4efe6] border-white/5", suave: "text-white/45", hover: "hover:bg-white/5", ativo: "bg-white/10", campo: "bg-white/10 placeholder:text-white/40", linha: "bg-white/10", seg: "bg-white/5", segAtivo: "bg-white/15", dica: "bg-[#f4efe6] text-tinta" }
    : { aside: "bg-white text-tinta border-linha", suave: "text-suave", hover: "hover:bg-fundo", ativo: "bg-fundo", campo: "bg-fundo placeholder:text-suave", linha: "bg-linha", seg: "bg-fundo", segAtivo: "bg-white shadow-sm", dica: "bg-tinta text-white" };

  /** Balão com o nome do item quando o menu está recolhido. */
  const Dica = ({ t }: { t: string }) =>
    recolhido ? (
      <span className={`pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${c.dica}`}>
        {t}
      </span>
    ) : null;

  const Contador = ({ n }: { n: number }) => (
    <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-[var(--destaque)] px-1.5 text-[11px] font-bold text-[var(--destaque-texto)] ${recolhido ? "absolute -right-1 -top-1" : "ml-auto"}`}>{n}</span>
  );

  // o botão é uma pausa: ligado, a loja segue o horário de funcionamento (se estiver no automático)
  const agora = abertaAgora(loja);
  const rotulo = agora ? "Loja aberta" : loja.aberta ? "Fora do horário" : "Loja fechada";
  const Alternar = ({ className = "", compacto = false }: { className?: string; compacto?: boolean }) => (
    <button
      onClick={trocar}
      disabled={trocando}
      aria-label={loja.aberta ? `${rotulo}. Fechar a loja` : "Loja fechada. Abrir a loja"}
      className={`group relative flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${agora ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"} ${className}`}
    >
      {!compacto && (
        <span className="text-left leading-tight">
          {rotulo}
          {loja.aberta && loja.horarioAuto && <span className="block text-[11px] font-medium opacity-70">abre e fecha pelo horário</span>}
          {comIfood && <span className="block text-[11px] font-medium opacity-70">aqui e no iFood</span>}
        </span>
      )}
      {trocando ? <Loader2 className="size-4 animate-spin" /> : (
        <span className={`h-5 w-9 shrink-0 rounded-full p-0.5 ${loja.aberta ? "bg-green-600" : "bg-red-400"}`}>
          <span className={`block size-4 rounded-full bg-white transition-transform ${loja.aberta ? "translate-x-4" : ""}`} />
        </span>
      )}
      <Dica t={rotulo} />
    </button>
  );

  // sem o WhatsApp confirmado, o servidor não abre a loja: primeiro o código
  if (carregado && email && !whatsappOk) return <ConfirmarWhatsapp sair={deslogar} />;

  return (
    <div className={`visual-marca min-h-dvh md:flex ${painelEscuro ? "painel-escuro" : ""}`} style={varsPainel}>
      {/* ---------- Menu lateral (computador) ---------- */}
      <aside
        className={`sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-r py-5 transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] md:flex ${recolhido ? "w-[76px] px-3" : "w-[264px] px-4"} ${c.aside}`}
      >
        {/* Marca + recolher */}
        <div className={`relative flex items-center gap-3 ${recolhido ? "justify-center" : "px-1"}`}>
          <Link href="/" aria-label={MARCA.nome} className="shrink-0">
            <FomiSelo className="size-10" />
          </Link>
          {!recolhido && <FomiNome altura={24} />}
          <button
            onClick={() => setRecolhido((r) => !r)}
            aria-label={recolhido ? "Abrir o menu" : "Recolher o menu"}
            className={`absolute grid size-7 place-items-center rounded-full bg-[var(--destaque)] text-[var(--destaque-texto)] shadow-md ring-4 ${escuro ? "ring-[#232120]" : "ring-white"} ${recolhido ? "-right-[26px]" : "-right-[30px]"}`}
          >
            <ChevronLeft className={`size-4 transition-transform duration-200 ${recolhido ? "rotate-180" : ""}`} />
          </button>
        </div>


        {/* Busca */}
        {recolhido ? (
          <button
            onClick={() => { setRecolhido(false); setTimeout(() => buscaRef.current?.focus(), 220); }}
            aria-label="Buscar no menu"
            className={`group relative mx-auto mt-5 grid size-11 place-items-center rounded-xl ${c.campo.split(" ")[0]}`}
          >
            <Search className="size-[18px]" />
            <Dica t="Buscar" />
          </button>
        ) : (
          <label className="relative mt-5 block">
            <Search className={`pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 ${c.suave}`} />
            <input
              ref={buscaRef}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setBusca("");
                if (e.key === "Enter" && grupos[0]) { router.push(grupos[0].itens[0].href); setBusca(""); }
              }}
              placeholder="Buscar..."
              aria-label="Buscar no menu"
              className={`w-full rounded-xl py-2.5 pl-10 pr-3 text-sm outline-none ring-[var(--destaque)] focus:ring-2 ${c.campo}`}
            />
          </label>
        )}

        {/* Itens */}
        <nav className={`mt-4 flex-1 ${recolhido ? "" : "sem-barra -mx-4 overflow-y-auto px-4"}`}>
          {grupos.map((g, gi) => (
            <div key={g.titulo}>
              {gi > 0 && <div className={`my-3 h-px ${c.linha}`} />}
              <p className={`mb-1 text-xs font-medium ${c.suave} ${recolhido ? "text-center text-[10px]" : "px-3"}`}>{g.titulo}</p>
              {g.itens.map(({ href, t, icone: Icone, pro }) => {
                const ativo = ehAtivo(href);
                const travado = pro && montado && !plano.pro;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={ativo ? "page" : undefined}
                    className={`group relative my-0.5 flex items-center gap-3 rounded-xl text-sm font-semibold ${recolhido ? "mx-auto size-11 justify-center" : "px-3 py-2.5"} ${ativo ? c.ativo : c.hover}`}
                  >
                    {/* marca do item ativo na borda do menu */}
                    {ativo && <span className={`absolute top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-[var(--destaque)] ${recolhido ? "-left-3" : "-left-4"}`} />}
                    <Icone className="size-[19px] shrink-0" strokeWidth={ativo ? 2.25 : 1.9} />
                    {!recolhido && <span className="truncate">{t}</span>}
                    {href === "/painel" && montado && novos > 0 && <Contador n={novos} />}
                    {travado && !recolhido && <Lock className="ml-auto size-3.5 opacity-50" aria-label="Plano Pro" />}
                    <Dica t={travado ? `${t} · Pro` : t} />
                  </Link>
                );
              })}
            </div>
          ))}
          {!grupos.length && <p className={`px-3 py-2 text-sm ${c.suave}`}>Nada encontrado.</p>}
          {!filtro && (
            <Link
              href={`/loja/${loja.slug}`}
              target="_blank"
              className={`group relative my-0.5 flex items-center gap-3 rounded-xl text-sm font-semibold ${recolhido ? "mx-auto size-11 justify-center" : "px-3 py-2.5"} ${c.hover}`}
            >
              <ExternalLink className="size-[19px] shrink-0" strokeWidth={1.9} />
              {!recolhido && "Ver meu cardápio"}
              <Dica t="Ver meu cardápio" />
            </Link>
          )}
          {!filtro && admin && (
            <Link href="/admin" className={`group relative my-0.5 flex items-center gap-3 rounded-xl text-sm font-semibold ${recolhido ? "mx-auto size-11 justify-center" : "px-3 py-2.5"} ${c.hover}`}>
              <ShieldCheck className="size-[19px] shrink-0" strokeWidth={1.9} />
              {!recolhido && "Admin"}
              <Dica t="Admin" />
            </Link>
          )}
        </nav>

        {montado && (
          <div className="space-y-3 pt-3">
            {Alternar({ className: recolhido ? "mx-auto w-11 justify-center px-0" : "w-full", compacto: recolhido })}

            {/* Tema do menu */}
            {recolhido ? (
              <button onClick={() => setEscuro((e) => !e)} aria-label={painelEscuro ? "Usar modo claro" : "Usar modo escuro"} className={`group relative mx-auto grid size-11 place-items-center rounded-xl ${c.hover}`}>
                {painelEscuro ? <Moon className="size-[18px]" /> : <Sun className="size-[18px]" />}
                <Dica t={painelEscuro ? "Modo escuro" : "Modo claro"} />
              </button>
            ) : (
              <div className={`flex rounded-xl p-1 text-sm font-semibold ${c.seg}`} role="radiogroup" aria-label="Tema do menu">
                {[[false, "Claro", Sun], [true, "Escuro", Moon]].map(([v, t, I]) => {
                  const Icone = I as LucideIcon;
                  return (
                    <button key={t as string} role="radio" aria-checked={painelEscuro === v} onClick={() => setEscuro(v as boolean)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 transition-colors ${painelEscuro === v ? c.segAtivo : c.suave}`}>
                      <Icone className="size-4" /> {t as string}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Usuário */}
            <div className={`flex items-center gap-3 ${recolhido ? "justify-center" : "px-1"}`}>
              <button onClick={recolhido ? deslogar : undefined} tabIndex={recolhido ? 0 : -1} aria-label={recolhido ? "Sair do painel" : undefined} className="group relative shrink-0">
                <span className="grid size-10 place-items-center rounded-full bg-[var(--destaque)] text-sm font-bold uppercase text-[var(--destaque-texto)]">{nome?.[0] ?? email?.[0]}</span>
                {recolhido && <Dica t="Sair" />}
              </button>
              {!recolhido && (
                <>
                  <div className="min-w-0 flex-1 leading-tight">
                    <Link href="/painel/configuracoes?aba=conta" className="block truncate text-sm font-bold capitalize hover:underline">{nome}</Link>
                    <p className={`truncate text-xs ${c.suave}`} title={email ?? ""}>{plano.pro ? "Plano Pro" : "Plano Grátis"} · {email}</p>
                  </div>
                  <button onClick={deslogar} aria-label="Sair do painel" title="Sair" className={`grid size-9 shrink-0 place-items-center rounded-lg ${c.hover}`}>
                    <LogOut className="size-[18px]" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* ---------- Menu no celular ---------- */}
      <div className="sticky top-0 z-30 border-b border-linha bg-white md:hidden">
        <nav className="sem-barra flex gap-1 overflow-x-auto p-3">
          {GRUPOS.flatMap((g) => g.itens).map(({ href, t, icone: Icone, pro }) => {
            const ativo = ehAtivo(href);
            return (
              <Link key={href} href={href} className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${ativo ? "bg-tinta text-white" : "hover:bg-fundo"}`}>
                <Icone className="size-[18px]" /> {t}
                {pro && montado && !plano.pro && <Lock className="size-3.5 opacity-50" aria-label="Plano Pro" />}
                {href === "/painel" && montado && novos > 0 && <span className="rounded-full bg-[var(--destaque)] px-1.5 text-xs font-bold text-[var(--destaque-texto)]">{novos}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      <main className="min-w-0 flex-1 p-4 md:p-8">
        {teste && (
          <div role="status" className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-amber-100 px-4 py-3 text-sm text-amber-950">
            <p className="flex-1"><b>Modo teste:</b> mexa à vontade, mas nada fica salvo. Ao recarregar a página, tudo volta ao exemplo.</p>
            <Link href="/entrar?modo=criar" onClick={() => sair()} className="rounded-full bg-amber-950 px-4 py-2 font-bold text-amber-50">Criar minha conta grátis</Link>
          </div>
        )}
        {/* no celular o botão de abrir/fechar fica no topo da página */}
        {montado && email && (
          <div className="mb-4 flex gap-2 md:hidden">
            {Alternar({ className: "flex-1" })}
            <button onClick={deslogar} aria-label="Sair do painel" className="flex items-center gap-1.5 rounded-xl border border-linha bg-white px-3 text-sm font-semibold">
              <LogOut className="size-4" /> Sair
            </button>
          </div>
        )}
        {(falha || semSalvar) && (
          <p role="alert" className="mb-4 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">
            {falha ? `Não consegui carregar sua loja: ${falha}` : `Uma mudança não foi salva: ${semSalvar}`}
          </p>
        )}
        {montado && email && pronto ? children : !falha && <Loader2 className="mx-auto mt-20 size-6 animate-spin text-suave" aria-label="Carregando" />}
      </main>
      {aviso && (
        <div role="status" className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${aviso.ok ? "bg-tinta" : "bg-red-600"}`}>
          {aviso.t}
        </div>
      )}
    </div>
  );
}

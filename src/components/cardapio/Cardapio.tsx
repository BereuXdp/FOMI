"use client";

import { Clock, Copy, Heart, LogOut, MapPin, MessageCircle, Phone, Play, QrCode, Search, Share2, ShoppingBag, Sparkles, Users, Utensils } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import QR from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import { Foto } from "@/components/Foto";
import { FomiLogo } from "@/components/Logo";
import { TemaLoja } from "@/components/TemaLoja";
import { usePlano, usePodePedir } from "@/components/plano";
import { Avatar, Campo, Folha, estiloInput, useDialogo } from "@/components/ui";
import { brl, estiloDe, mostra, naCategoria, novoId, somaItens } from "@/lib/formato";
import { NomeEtiqueta } from "@/lib/etiquetas";
import { abertaAgora, categoriaVisivel } from "@/lib/horario";
import type { DadosPrevia } from "@/components/PreviaCelular";
import { abrirLoja, useEu, useGrupoAoVivo, useLoja } from "@/lib/store";
import { itemPadrao } from "@/lib/sugestao";
import type { ItemCarrinho, Produto } from "@/lib/tipos";
import { Assistente } from "./Assistente";
import { Gourmet, paletaGourmet } from "./Gourmet";
import { AvisoCategoria, Extras, FimCardapio } from "./Extras";
import { Bistro, Vitrine, Minimal, Noturno } from "./TemasExtras";
import { MontaPraMim } from "./MontaPraMim";
import { Mascote } from "@/components/Mascote";
import { ProdutoFolha } from "./ProdutoFolha";
import { Reels, useFavoritos } from "./Reels";
import { Sacola } from "./Sacola";

const avisarPrevia = () => window.parent.postMessage({ tipo: "fomi-previa-pronta" }, location.origin);

/** Conta a abertura do cardápio, ou de um prato (`produto`), para o dashboard do dono. */
function contarAcesso(slug: string, produto?: string) {
  let visitante = localStorage.getItem("fomi-visitante");
  if (!visitante) localStorage.setItem("fomi-visitante", (visitante = novoId()));
  const corpo = produto ? { visitante, produto } : { visitante, mesa: new URLSearchParams(location.search).has("mesa") };
  fetch(`/api/lojas/${encodeURIComponent(slug)}/acesso`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).catch(() => {});
}

export function Cardapio({ slug }: { slug: string }) {
  const [estado, setEstado] = useState<"carregando" | "ok" | "faltou">("carregando");
  useEffect(() => {
    document.documentElement.classList.add("sem-barra");
    return () => document.documentElement.classList.remove("sem-barra");
  }, []);
  useEffect(() => {
    abrirLoja(slug).then(() => {
      setEstado("ok");
      if (window.parent !== window) return avisarPrevia();
      contarAcesso(slug);
    }, () => setEstado("faltou"));
  }, [slug]);
  // dentro da prévia do painel (Personalizar): mostra o rascunho que o painel manda
  useEffect(() => {
    if (window.parent === window) return;
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== window.parent || e.data?.tipo !== "fomi-previa") return;
      const { loja, categorias, produtos } = e.data as DadosPrevia;
      // o painel manda tudo, inclusive promoções fora do horário: aqui some o que o cliente não veria
      const visiveis = categorias?.filter((c) => categoriaVisivel(c));
      useLoja.setState({
        loja,
        ...(visiveis && { categorias: visiveis }),
        ...(produtos && visiveis && { produtos: produtos.filter((p) => visiveis.some((c) => naCategoria(p, c.id))) }),
      });
    };
    addEventListener("message", ouvir);
    return () => removeEventListener("message", ouvir);
  }, []);
  if (estado === "carregando") return <div className="min-h-dvh" />;
  if (estado === "faltou")
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-lg font-bold">Cardápio não encontrado</p>
          <Link href="/" className="text-cor font-semibold">Ir para o início</Link>
        </div>
      </div>
    );
  return <Tela />;
}

function Tela() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const mesa = Number(params.get("mesa")) || undefined;
  const podePedir = usePodePedir();
  // sem pedidos pelo cardápio, link de grupo não faz nada
  const codigo = podePedir ? params.get("grupo")?.toUpperCase() ?? undefined : undefined;

  const { loja, categorias, produtos, carrinho, grupos, adicionar, adicionarNoGrupo, criarGrupo, entrarGrupo, sairGrupo, cancelarGrupo } = useLoja();
  const { confirmar, dialogo } = useDialogo();
  const { pro } = usePlano();
  const { eu, definir, carregado } = useEu();
  useGrupoAoVivo(codigo);
  const grupo = codigo ? grupos[codigo] : undefined;
  const noGrupo = !!(grupo && eu && grupo.participantes.some((p) => p.id === eu.id));

  const [aberto, setAberto] = useState<Produto | null>(null);
  const vistoId = aberto?.id;
  useEffect(() => { if (vistoId) contarAcesso(loja.slug, vistoId); }, [vistoId, loja.slug]);
  const [sacola, setSacola] = useState(false);
  const [monta, setMonta] = useState(false);
  const [pedirNome, setPedirNome] = useState<null | "criar" | "entrar">(null);
  const [convite, setConvite] = useState(false);
  const [busca, setBusca] = useState("");
  const [ativa, setAtiva] = useState<string | undefined>(categorias[0]?.id);
  const [pulo, setPulo] = useState(0);
  const [reels, setReels] = useState<{ inicio?: string } | null>(null);
  const [chat, setChat] = useState<{ sobre?: Produto | null } | null>(null);
  const { favs, alternar: curtir } = useFavoritos();

  // link direto para um prato (?prato=id): abre ele
  useEffect(() => {
    const id = params.get("prato");
    const p = id && produtos.find((x) => x.id === id);
    if (p) setAberto(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Entrando por link de grupo: pede o nome e entra
  useEffect(() => {
    if (!carregado || !codigo || !grupo || grupo.status !== "aberto" || saiuDe.current === codigo) return;
    if (!eu) setPedirNome("entrar");
    else if (!noGrupo) entrarGrupo(codigo, eu);
  }, [carregado, codigo, grupo, eu, noGrupo, entrarGrupo]);

  // Quando o dono envia o pedido do grupo, todo mundo vai para o acompanhamento
  useEffect(() => {
    if (grupo?.status === "enviado" && grupo.pedidoId) router.push(`/pedido/${grupo.pedidoId}`);
  }, [grupo?.status, grupo?.pedidoId, router]);

  const itensVisiveis = noGrupo ? grupo!.itens : carrinho;
  const qtd = itensVisiveis.reduce((s, i) => s + i.qtd, 0);
  const total = somaItens(itensVisiveis);

  const colocar = (i: ItemCarrinho) => {
    if (noGrupo) adicionarNoGrupo(codigo!, { ...i, participanteId: eu!.id });
    else adicionar(i);
    setPulo((p) => p + 1);
  };

  /** Botão "Adicionar" rápido (reels e assistente): se o prato pede escolhas, abre a ficha dele. */
  const adicionarRapido = (p: Produto): "adicionado" | "abrir" => {
    if (p.complementos.some((g) => g.min > 0)) {
      setAberto(p);
      return "abrir";
    }
    colocar(itemPadrao(p));
    return "adicionado";
  };

  const comecarGrupo = (nome?: string) => {
    const pessoa = nome ? definir(nome) : eu;
    if (!pessoa) return setPedirNome("criar");
    const c = criarGrupo(pessoa);
    const q = new URLSearchParams(params.toString());
    q.set("grupo", c);
    router.replace(`${pathname}?${q}`);
    setConvite(true);
  };

  /** Tira o código do grupo do endereço (senão a tela entra de novo no grupo sozinha). */
  const semGrupoNaUrl = () => {
    const q = new URLSearchParams(params.toString());
    q.delete("grupo");
    router.replace(q.size ? `${pathname}?${q}` : pathname);
  };

  const souDono = !!(grupo && eu && grupo.donoId === eu.id);
  // grupo de onde a pessoa acabou de sair: não entra de novo sozinha enquanto o link ainda tem o código
  const saiuDe = useRef<string | null>(null);
  const sairDoGrupo = async () => {
    if (!grupo || !eu || !codigo) return;
    const meus = grupo.itens.filter((i) => i.participanteId === eu.id).length;
    const ok = souDono
      ? await confirmar("Cancelar o pedido em grupo?", `O grupo acaba para todo mundo${grupo.participantes.length > 1 ? ` (${grupo.participantes.length - 1} outra(s) pessoa(s))` : ""}.${meus ? " O que você escolheu volta para a sua sacola." : ""}`, "Cancelar grupo")
      : await confirmar("Sair do grupo?", meus ? "O que você escolheu sai do pedido do grupo e volta para a sua sacola." : "Você deixa de fazer parte deste pedido.", "Sair do grupo");
    if (!ok) return;
    saiuDe.current = codigo;
    if (souDono) cancelarGrupo(codigo);
    else sairGrupo(codigo, eu.id);
    setSacola(false);
    semGrupoNaUrl();
  };

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return t ? produtos.filter((p) => `${p.nome} ${p.descricao}`.toLowerCase().includes(t)) : produtos;
  }, [busca, produtos]);
  const destaques = produtos.filter((p) => p.disponivel && p.tags.includes("mais_pedido"));

  // Destaca a categoria visível na barra
  const secoes = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setAtiva(e.target.getAttribute("data-cat") ?? undefined)),
      { rootMargin: "-120px 0px -65% 0px" },
    );
    Object.values(secoes.current).forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [filtrados]);

  const r = loja.recursos;
  const layout = loja.tema.layout;
  const estilo = estiloDe(loja);
  const gourmet = estilo === "gourmet";
  const Outro = gourmet ? Gourmet : estilo === "minimal" ? Minimal : estilo === "noturno" ? Noturno : estilo === "bistro" ? Bistro : estilo === "vitrine" ? Vitrine : null;

  const fim = busca ? null : <FimCardapio loja={loja} categorias={categorias} produtos={produtos} abrir={setAberto} pro={pro} />;

  return (
    <TemaLoja loja={loja} className={gourmet ? "" : "pb-28"}>
      {Outro ? (
        <Outro loja={loja} categorias={categorias} produtos={filtrados} busca={busca} setBusca={setBusca} abrir={setAberto} pro={pro} mesa={mesa} fim={fim}
          extras={busca ? null : <Extras loja={loja} categorias={categorias} produtos={produtos} abrir={setAberto} pro={pro} />} />
      ) : (
      <div className="mx-auto max-w-3xl">
        {/* Capa */}
        <header className="relative">
          <Foto src={loja.capa} emoji={loja.logoEmoji} className="h-44 w-full sm:h-56 sm:rounded-b-3xl" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent sm:rounded-b-3xl" />
          {mesa && (
            <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-[#1a1a1a] shadow">
              <Utensils className="size-4" /> Mesa {mesa}
            </span>
          )}
        </header>

        <section className="relative -mt-10 px-4">
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="-mt-12 grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-cor text-4xl shadow">
                {loja.logo ? <img src={loja.logo} alt="" className="size-full object-cover" /> : loja.logoEmoji}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="titulo-loja text-2xl font-extrabold leading-tight">{loja.nome}</h1>
                <p className="text-sm text-suave">{loja.descricao}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {/* fechada aparece sempre: o cliente precisa saber */}
              {(mostra(loja, "horario") || !abertaAgora(loja)) && (
                <span className={`flex items-center gap-1.5 font-bold ${abertaAgora(loja) ? "text-green-700" : "text-red-600"}`}>
                  <span className={`size-2 rounded-full ${abertaAgora(loja) ? "bg-green-600" : "bg-red-500"}`} />
                  {abertaAgora(loja) ? "Aberto agora" : loja.abreEm ? `Fechado · abre ${loja.abreEm}` : "Fechado"}
                </span>
              )}
              {mostra(loja, "tempoEntrega") && loja.tempoEntrega && <span className="flex items-center gap-1.5 text-suave"><Clock className="size-4" /> {loja.tempoEntrega}</span>}
              {mostra(loja, "taxaEntrega") && <span className="text-suave">Entrega {loja.taxaEntrega ? brl(loja.taxaEntrega) : "grátis"}</span>}
              {mostra(loja, "pedidoMinimo") && loja.pedidoMinimo > 0 && <span className="text-suave">Mínimo {brl(loja.pedidoMinimo)}</span>}
              {mostra(loja, "endereco") && loja.endereco && <span className="flex items-center gap-1.5 text-suave"><MapPin className="size-4" /> {loja.endereco}</span>}
            </div>
            {mostra(loja, "whatsapp") && loja.whatsapp && (
              <div className="mt-4 flex gap-2 border-t border-linha pt-4">
                <a
                  href={`https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(`Olá, ${loja.nome}! Vim pelo cardápio digital${mesa ? ` (mesa ${mesa})` : ""}.`)}`}
                  target="_blank" rel="noreferrer"
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white"
                >
                  <MessageCircle className="size-4" /> Falar com a loja
                </a>
                <a href={`tel:+${loja.whatsapp}`} aria-label={`Ligar para ${loja.nome}`} className="flex items-center justify-center gap-2 rounded-full border border-linha px-4 py-2.5 text-sm font-semibold">
                  <Phone className="size-4" /> Ligar
                </a>
              </div>
            )}
          </div>
        </section>

        <Extras loja={loja} categorias={categorias} produtos={produtos} abrir={setAberto} pro={pro} className="mx-4 mt-4" />

        {/* Diferenciais */}
        {noGrupo ? (
          <section className="mx-4 mt-4 rounded-3xl border-2 border-dashed border-cor bg-cor-suave p-4">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {grupo!.participantes.slice(0, 5).map((p) => <Avatar key={p.id} nome={p.nome} cor={p.cor} />)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-tight">Pedido em grupo · {codigo}</p>
                <p className="text-xs text-suave">{grupo!.participantes.length} pessoa(s) pedindo juntas. Tudo cai no mesmo pedido.</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setConvite(true)} className="bg-cor flex flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold text-white">
                <Share2 className="size-4" /> Chamar
              </button>
              <button onClick={sairDoGrupo} className="flex items-center gap-1.5 rounded-full border border-linha bg-white px-3.5 py-2 text-sm font-semibold">
                <LogOut className="size-4" /> {souDono ? "Cancelar grupo" : "Sair do grupo"}
              </button>
            </div>
          </section>
        ) : codigo && (!grupo || grupo.status !== "aberto") ? (
          <div className="mx-4 mt-4 flex items-center gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
            <p className="flex-1">{grupo?.status === "cancelado" ? "Quem criou cancelou esse pedido em grupo." : "Esse pedido em grupo não existe mais ou já foi enviado."}</p>
            <button onClick={semGrupoNaUrl} className="shrink-0 rounded-full bg-white px-3 py-1.5 font-semibold text-[#1a1a1a]">Pedir sozinho</button>
          </div>
        ) : podePedir && (r.grupo || r.montaPraMim) && (
          <section className={`mx-4 mt-4 grid gap-3 ${r.grupo && r.montaPraMim ? "sm:grid-cols-2" : ""}`}>
            {r.grupo && (
              <button onClick={() => comecarGrupo()} className="flex items-center gap-3 rounded-3xl bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5">
                <span className="bg-cor grid size-12 shrink-0 place-items-center rounded-2xl text-white"><Users className="size-6" /></span>
                <span>
                  <b className="block">Pedir em grupo</b>
                  <span className="text-sm text-suave">Cada um escolhe do próprio celular. A conta já vem dividida.</span>
                </span>
              </button>
            )}
            {r.montaPraMim && (
              <button onClick={() => setMonta(true)} className="flex items-center gap-3 rounded-3xl bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tinta text-white"><Sparkles className="size-6" /></span>
                <span>
                  <b className="block">Monta pra mim</b>
                  <span className="text-sm text-suave">Diga quantos são e quanto querem gastar.</span>
                </span>
              </button>
            )}
          </section>
        )}

        {/* Pratos em tela cheia (modo reels) */}
        {r.reels !== false && !busca && (
          <section className="mt-5">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-lg font-extrabold">Veja os pratos</h2>
              <button onClick={() => setReels({})} className="text-cor flex items-center gap-1 text-sm font-bold">
                <Play className="size-4 fill-current" /> Tela cheia
              </button>
            </div>
            <div className="sem-barra mt-3 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
              {produtos.filter((p) => p.disponivel && p.foto).slice(0, 10).map((p) => (
                <button
                  key={p.id}
                  onClick={() => setReels({ inicio: p.id })}
                  aria-label={`Ver ${p.nome} em tela cheia`}
                  className="relative aspect-[9/14] w-28 shrink-0 snap-start overflow-hidden rounded-2xl text-left text-white"
                >
                  <Foto src={p.foto} emoji={p.emoji} alt="" className="absolute inset-0 size-full" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-black/35 backdrop-blur"><Play className="size-3 fill-current" /></span>
                  <span className="absolute inset-x-2 bottom-2 text-xs font-bold leading-tight">
                    <span className="line-clamp-2">{p.nome}</span>
                    <span className="mt-0.5 block font-extrabold">{brl(p.preco)}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Favoritos do cliente */}
        {!busca && favs.length > 0 && (
          <section className="mt-5">
            <h2 className="flex items-center gap-1.5 px-4 text-lg font-extrabold"><Heart className="size-4 fill-[#ff3d57] text-[#ff3d57]" /> Seus favoritos</h2>
            <div className="sem-barra mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
              {produtos.filter((p) => favs.includes(p.id)).map((p) => (
                <button key={p.id} onClick={() => setAberto(p)} className="flex shrink-0 items-center gap-2.5 rounded-2xl bg-white p-2 pr-4 text-left shadow-sm">
                  <Foto src={p.foto} emoji={p.emoji} alt="" className="size-11 rounded-xl" />
                  <span className="leading-tight"><span className="block text-sm font-bold">{p.nome}</span><span className="text-sm text-suave">{brl(p.preco)}</span></span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Busca + categorias */}
        <div className="sticky top-0 z-30 mt-4 bg-fundo/95 px-4 pb-2 pt-3 backdrop-blur">
          {r.busca && (
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-suave" />
              <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={`Buscar em ${loja.nome}`} className={`${estiloInput} pl-11`} />
            </div>
          )}
          <nav className="sem-barra -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            {categorias.map((c) => (
              <a
                key={c.id}
                href={`#cat-${c.id}`}
                onClick={() => setAtiva(c.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${ativa === c.id ? "bg-tinta text-fundo" : "bg-white"}`}
              >
                {c.nome}
              </a>
            ))}
          </nav>
        </div>

        {/* Destaques */}
        {r.destaques && !busca && destaques.length > 0 && (
          <section className="mt-3">
            <h2 className="px-4 text-lg font-extrabold">Os mais pedidos</h2>
            <div className="sem-barra mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
              {destaques.map((p) => (
                <button key={p.id} onClick={() => setAberto(p)} className="w-40 shrink-0 snap-start overflow-hidden rounded-2xl bg-white text-left shadow-sm">
                  <Foto src={p.foto} emoji={p.emoji} alt={p.nome} className="h-28 w-full" />
                  <div className="p-3">
                    <p className="line-clamp-1 text-sm font-bold">{p.nome}</p>
                    <p className="text-cor text-sm font-bold">{brl(p.preco)}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Produtos */}
        {categorias.map((c) => {
          const lista = filtrados.filter((p) => naCategoria(p, c.id));
          if (!lista.length) return null;
          return (
            <section key={c.id} id={`cat-${c.id}`} data-cat={c.id} ref={(el) => { secoes.current[c.id] = el; }} className="scroll-mt-36 px-4 pt-6">
              <h2 className="titulo-loja text-lg font-extrabold">{c.nome}</h2>
              <AvisoCategoria c={c} className="mt-0.5" />
              <div className="h-3" />
              <div className={layout === "lista" ? "divide-y divide-linha overflow-hidden rounded-3xl bg-white shadow-sm" : layout === "grade" ? "grid grid-cols-2 gap-3 sm:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}>
                {lista.map((p) => <CartaoProduto key={p.id} p={p} layout={layout} abrir={() => setAberto(p)} />)}
              </div>
            </section>
          );
        })}
        {busca && !filtrados.length && <p className="px-4 py-10 text-center text-suave">Nada encontrado para “{busca}”.</p>}

        {fim}
        <footer className="px-4 py-10 text-center text-xs text-suave">
          {mostra(loja, "horario") && loja.horario && <>{loja.horario} · </>}<Link href="/painel" className="underline">Sou o dono</Link>
          {!pro && (
            <Link href="/" className="mx-auto mt-4 flex w-fit items-center gap-1.5 rounded-full border border-linha bg-white px-3 py-1.5 font-semibold text-[#1a1a1a]">
              Feito com <FomiLogo tamanho={18} /> · crie o seu grátis
            </Link>
          )}
        </footer>
      </div>
      )}

      {/* Barra da sacola */}
      {podePedir && qtd > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4">
          <button
            onClick={() => setSacola(true)}
            aria-label={`${noGrupo ? "Ver pedido do grupo" : "Ver sacola"}: ${qtd} ${qtd === 1 ? "item" : "itens"}, ${brl(total)}`}
            className="bg-cor mx-auto flex w-full max-w-3xl items-center gap-3 rounded-full py-2.5 pl-2.5 pr-5 text-white shadow-xl active:scale-[.98]"
          >
            <span key={pulo} className="anim-pulo relative grid size-10 place-items-center rounded-full bg-white/15">
              <ShoppingBag className="size-5" />
              <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-white text-[11px] font-extrabold text-[#1a1a1a] tabular-nums">{qtd}</span>
            </span>
            <span className="flex-1 text-left font-semibold">{noGrupo ? "Pedido do grupo" : "Sacola"}</span>
            <span className="font-bold tabular-nums">{brl(total)}</span>
          </button>
        </div>
      )}

      {/* Assistente */}
      {r.assistente !== false && !chat && (
        <button
          onClick={() => setChat({})}
          aria-label="Me ajuda a escolher"
          title="Me ajuda a escolher"
          style={gourmet ? { background: paletaGourmet(loja).escura, color: "#fffdf4" } : undefined}
          className={`fixed right-4 z-40 grid size-16 place-items-center rounded-full shadow-xl ring-1 ring-white/15 active:scale-95 ${gourmet ? "" : "bg-tinta text-fundo"} transition-[bottom,scale] duration-200 ${podePedir && qtd > 0 ? "bottom-24" : "bottom-5"}`}
        >
          <Mascote largura={62} className="translate-x-[5px] -translate-y-0.5" />
        </button>
      )}

      <Reels
        aberta={!!reels}
        fechar={() => setReels(null)}
        produtos={produtos}
        categorias={categorias}
        inicio={reels?.inicio}
        favs={favs}
        curtir={curtir}
        adicionar={podePedir ? adicionarRapido : undefined}
        perguntar={(p) => setChat({ sobre: p })}
        qtd={qtd}
        total={total}
        abrirSacola={() => { setReels(null); setSacola(true); }}
      />
      <Assistente
        aberto={!!chat}
        fechar={() => setChat(null)}
        sobre={chat?.sobre}
        loja={loja}
        produtos={produtos}
        categorias={categorias}
        verPrato={(p) => setAberto(p)}
        adicionar={podePedir ? adicionarRapido : undefined}
      />
      <ProdutoFolha produto={aberto} fechar={() => setAberto(null)} adicionar={colocar} soVer={!podePedir} perguntar={r.assistente !== false ? (p) => setChat({ sobre: p }) : undefined} />
      <Sacola aberta={sacola} fechar={() => setSacola(false)} mesa={mesa} grupo={noGrupo ? grupo : undefined} eu={eu} />
      <MontaPraMim aberta={monta} fechar={() => setMonta(false)} produtos={produtos} categorias={categorias} colocar={(itens) => itens.forEach(colocar)} />
      <PedirNome
        modo={pedirNome}
        fechar={() => { if (pedirNome === "entrar") semGrupoNaUrl(); setPedirNome(null); }}
        dono={grupo?.participantes.find((p) => p.id === grupo.donoId)?.nome}
        confirmar={(nome) => {
          if (pedirNome === "criar") comecarGrupo(nome);
          else if (codigo) entrarGrupo(codigo, definir(nome));
          setPedirNome(null);
        }}
      />
      {dialogo}
      <Convite aberta={convite} fechar={() => setConvite(false)} codigo={codigo} />
    </TemaLoja>
  );
}

function CartaoProduto({ p, layout, abrir }: { p: Produto; layout: string; abrir: () => void }) {
  const esgotado = !p.disponivel;
  const etiquetas = (
    <div className="flex flex-wrap gap-1">
      {p.tags.filter((t) => t !== "mais_pedido").map((t) => (
        <span key={t} className="rounded-md bg-fundo px-1.5 py-0.5 text-[11px] font-semibold text-suave"><NomeEtiqueta id={t} /></span>
      ))}
      {p.serve > 1 && <span className="rounded-md bg-fundo px-1.5 py-0.5 text-[11px] font-semibold text-suave">Serve {p.serve}</span>}
    </div>
  );
  const preco = (
    <p className="flex items-baseline gap-2">
      <span className="font-bold">{esgotado ? "Esgotado" : brl(p.preco)}</span>
      {!esgotado && p.precoAntigo && <span className="text-xs text-suave line-through">{brl(p.precoAntigo)}</span>}
    </p>
  );

  if (layout === "lista")
    return (
      <button disabled={esgotado} onClick={abrir} className="flex w-full gap-4 p-4 text-left transition hover:bg-fundo/60 disabled:opacity-50">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="font-bold">{p.nome}</p>
          <p className="line-clamp-2 text-sm text-suave">{p.descricao}</p>
          {etiquetas}
          {preco}
        </div>
        <Foto src={p.foto} emoji={p.emoji} alt={p.nome} className="size-24 shrink-0 rounded-2xl sm:size-28" />
      </button>
    );

  return (
    <button disabled={esgotado} onClick={abrir} className="flex flex-col overflow-hidden rounded-3xl bg-white text-left shadow-sm transition hover:-translate-y-0.5 disabled:opacity-50">
      <Foto src={p.foto} emoji={p.emoji} alt={p.nome} className={`w-full ${layout === "grade" ? "aspect-square" : "aspect-[16/10]"}`} />
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <p className="font-bold leading-tight">{p.nome}</p>
        {layout === "destaque" && <p className="line-clamp-2 text-sm text-suave">{p.descricao}</p>}
        {etiquetas}
        <div className="mt-auto pt-1">{preco}</div>
      </div>
    </button>
  );
}

function PedirNome({ modo, fechar, confirmar, dono }: { modo: null | "criar" | "entrar"; fechar: () => void; confirmar: (n: string) => void; dono?: string }) {
  const [nome, setNome] = useState("");
  return (
    <Folha aberta={!!modo} fechar={fechar} titulo={modo === "entrar" ? `${dono ?? "Alguém"} te chamou pro pedido` : "Pedido em grupo"}>
      <form className="space-y-4 px-5 py-5" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) confirmar(nome.trim()); }}>
        <p className="text-sm text-suave">
          {modo === "entrar"
            ? "Escolha o que você quer. Tudo vai no mesmo pedido e a conta já sai dividida."
            : "Você cria o grupo, manda o link e cada pessoa escolhe do próprio celular. No fim você envia um pedido só."}
        </p>
        <Campo rotulo="Como te chamam?">
          <input autoFocus className={estiloInput} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={20} placeholder="Seu nome" />
        </Campo>
        <div className="flex gap-2">
          <button type="button" onClick={fechar} className="rounded-2xl border border-linha px-5 py-3.5 font-semibold">
            {modo === "entrar" ? "Pedir sozinho" : "Agora não"}
          </button>
          <button className="bg-cor flex-1 rounded-2xl py-3.5 font-bold text-white">{modo === "entrar" ? "Entrar no pedido" : "Criar grupo"}</button>
        </div>
      </form>
    </Folha>
  );
}

function Convite({ aberta, fechar, codigo }: { aberta: boolean; fechar: () => void; codigo?: string }) {
  const [qr, setQr] = useState("");
  const [copiado, setCopiado] = useState(false);
  const link = typeof window !== "undefined" && codigo ? `${location.origin}${location.pathname}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(location.search)), grupo: codigo })}` : "";
  useEffect(() => {
    if (aberta && link) QR.toDataURL(link, { margin: 1, width: 360 }).then(setQr);
  }, [aberta, link]);
  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Chame a galera">
      <div className="space-y-4 px-5 py-5 text-center">
        <p className="text-sm text-suave">Quem estiver junto aponta a câmera. Quem estiver longe recebe o link.</p>
        {qr ? <img src={qr} alt="QR code do pedido em grupo" className="mx-auto size-52 rounded-2xl border border-linha" /> : <QrCode className="mx-auto size-52 text-linha" />}
        <p className="text-3xl font-extrabold tracking-[0.3em]">{codigo}</p>
        <div className="flex gap-2">
          <button
            onClick={() => { navigator.clipboard.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 1500); }}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-linha py-3 font-bold"
          >
            <Copy className="size-4" /> {copiado ? "Copiado!" : "Copiar link"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Bora pedir junto? Escolhe o seu aqui: ${link}`)}`}
            target="_blank" rel="noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3 font-bold text-white"
          >
            <Share2 className="size-4" /> WhatsApp
          </a>
        </div>
        <p className="text-xs text-suave">Protótipo: para testar sozinho, abra o link em outra aba deste navegador. Cada aba vira uma pessoa.</p>
      </div>
    </Folha>
  );
}

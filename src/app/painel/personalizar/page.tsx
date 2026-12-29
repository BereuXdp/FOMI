"use client";

import { Check, Eye, EyeOff, ImagePlus, Upload } from "lucide-react";
import { FONTES_GOOGLE, faceFonte, familiaFonte, useFonteLoja } from "@/lib/fontes";
import { TrocarCardapio } from "@/components/Cardapios";
import { PALETAS_GOURMET, paletaGourmet } from "@/components/cardapio/Gourmet";
import { estiloDe, mostra } from "@/lib/formato";
import { MiniTema } from "@/components/cardapio/MiniTema";
import { useEffect, useState } from "react";
import { EditarBanners, EditarInfo } from "@/components/EditarExtras";
import { PreviaCelular } from "@/components/PreviaCelular";
import { Campo, estiloInput } from "@/components/ui";
import { MAX_ORIGINAL_MB, enviarFonte, useEnvioImagem } from "@/lib/imagem";
import { useLoja } from "@/lib/store";
import { DIAS, resumoHorario } from "@/lib/horario";
import type { Banner, CampoVisivel, Estilo, Horarios, Loja, Recursos, Tema, Turno } from "@/lib/tipos";

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const CORES = ["#D9342B", "#E03131", "#C2255C", "#9C36B5", "#1971C2", "#0C8599", "#2F9E44", "#5C940D", "#E67700", "#1A1A1A"];

function Opcoes<T extends string>({ valor, opcoes, mudar }: { valor: T; opcoes: [T, string][]; mudar: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map(([v, t]) => (
        <button key={v} onClick={() => mudar(v)} className={`rounded-xl border px-3.5 py-2 text-sm font-semibold ${valor === v ? "border-tinta bg-tinta text-white" : "border-linha bg-white"}`}>{t}</button>
      ))}
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
return (
  <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
    <h2 className="font-bold">{titulo}</h2>
    {children}
  </section>
);
}

function Dica({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 rounded-xl bg-fundo px-3 py-2 text-xs leading-relaxed text-suave">{children}</p>;
}

const chip = (sim: boolean) => `rounded-xl border px-3.5 py-2 text-sm ${sim ? "border-tinta bg-tinta text-white" : "border-linha bg-white"}`;

/** Fonte do nome da loja e dos títulos: as do tema, uma do Google Fonts ou o arquivo da fonte do restaurante. */
function FonteMarca({ loja, salvarLoja }: { loja: Loja; salvarLoja: (x: Partial<Loja>) => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const f = loja.fonte;
  const gourmet = estiloDe(loja) === "gourmet";
  // cada botão aparece escrito na própria fonte
  useEffect(() => {
    const l = Object.assign(document.createElement("style"), { textContent: FONTES_GOOGLE.map(faceFonte).join("") });
    document.head.appendChild(l);
    return () => l.remove();
  }, []);
  useFonteLoja(f?.url ? f : undefined);
  const enviar = async (arquivo?: File) => {
    if (!arquivo) return;
    setEnviando(true);
    setErro("");
    try {
      salvarLoja({ fonte: { nome: arquivo.name.replace(/\.[^.]+$/, ""), url: await enviarFonte(arquivo) } });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para enviar a fonte.");
    } finally {
      setEnviando(false);
    }
  };
  return (
    <div>
      <p className="text-sm font-semibold">{gourmet ? "Fonte dos títulos" : "Fonte do nome e dos títulos"}</p>
      <p className="mb-2 text-sm text-suave">Use a tipografia do restaurante: escolha uma parecida ou envie o arquivo da fonte.</p>
      <div className="flex flex-wrap gap-2">
        {gourmet
          ? ([["classica", "Clássica"], ["moderna", "Moderna"], ["arredondada", "Arredondada"]] as [Tema["fonte"], string][]).map(([v, t]) => (
              <button key={v} aria-pressed={!f && loja.tema.fonte === v} onClick={() => salvarLoja({ fonte: undefined, tema: { ...loja.tema, fonte: v } })} className={chip(!f && loja.tema.fonte === v)}>{t}</button>
            ))
          : <button aria-pressed={!f} onClick={() => salvarLoja({ fonte: undefined })} className={chip(!f)}>Igual ao resto do cardápio</button>}
        {FONTES_GOOGLE.map((n) => (
          <button key={n} aria-pressed={!f?.url && f?.nome === n} onClick={() => salvarLoja({ fonte: { nome: n } })} className={chip(!f?.url && f?.nome === n)} style={{ fontFamily: `"${n}"` }}>{n}</button>
        ))}
        {f?.url && <button aria-pressed className={chip(true)} style={{ fontFamily: `"${familiaFonte(f)}"` }}>{f.nome}</button>}
      </div>
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-suave/50 px-4 py-2 text-sm font-bold hover:border-tinta">
        <Upload className="size-4" /> {enviando ? "Enviando…" : "Enviar a fonte do restaurante"}
        <input type="file" accept=".woff2,.woff,.ttf,.otf" className="sr-only" onChange={(e) => enviar(e.target.files?.[0])} />
      </label>
      <Dica>Arquivo <b>WOFF2</b> (melhor), WOFF, TTF ou OTF, de até 3 MB. Use só fontes que o restaurante tem licença para usar na internet.</Dica>
      {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{erro}</p>}
    </div>
  );
}

export default function Personalizar() {
  const logo = useEnvioImagem();
  const capa = useEnvioImagem();
  // as mudanças ficam num rascunho, aparecem na prévia na hora e só vão para o cardápio no Salvar
  const { loja: salva, salvarLoja: gravar, categorias, produtos } = useLoja();
  const [inicio, setInicio] = useState(salva);
  const [loja, setLoja] = useState(salva);
  const [versao, setVersao] = useState(0);
  // o banner que está sendo montado aparece na prévia antes de ir para a lista
  const [rascunho, setRascunho] = useState<Banner | null>(null);
  const banners = loja.banners ?? [];
  const naPrevia = !rascunho ? loja : { ...loja, banners: banners.some((b) => b.id === rascunho.id) ? banners.map((b) => (b.id === rascunho.id ? rascunho : b)) : [...banners, rascunho] };
  const [salvou, setSalvou] = useState(false);
  const salvarLoja = (x: Partial<Loja>) => { setSalvou(false); setLoja((l) => ({ ...l, ...x })); };
  const chaves = (a: Loja, b: Loja) => [...new Set([...Object.keys(a), ...Object.keys(b)])] as (keyof Loja)[];
  const editados = chaves(loja, inicio).filter((k) => !igual(loja[k], inicio[k]));
  // mudou fora daqui (ex.: botão "Loja aberta"): entra no rascunho sem apagar o que está sendo editado
  useEffect(() => {
    setLoja((l) => {
      const n = { ...salva } as Record<string, unknown>;
      for (const k of chaves(l, inicio)) if (!igual(l[k], inicio[k])) n[k] = l[k];
      return n as Loja;
    });
    setInicio(salva);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salva]);
  const salvar = () => {
    gravar(Object.fromEntries(editados.map((k) => [k, loja[k]])) as Partial<Loja>);
    setSalvou(true);
  };
  const descartar = () => { setLoja(inicio); setVersao((v) => v + 1); };

  // fechar a página com mudança por salvar: o navegador pergunta
  useEffect(() => {
    if (!editados.length) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", segurar);
    return () => removeEventListener("beforeunload", segurar);
  }, [editados.length]);

  const tema = (t: Partial<Tema>) => salvarLoja({ tema: { ...loja.tema, ...t } });
  const recurso = (r: keyof Recursos) => salvarLoja({ recursos: { ...loja.recursos, [r]: !loja.recursos[r] } });
  const num = (s: string) => Number(s.replace(",", ".")) || 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Personalizar</h1>
          <p className="text-suave">Mude o que quiser e veja na prévia ao lado. Só vai para o cardápio quando você clicar em Salvar.</p>
          <TrocarCardapio rotulo="Personalizando:" className="mt-3" />
        </div>

        <div key={versao} className="space-y-5">
        <Bloco titulo="Tema">
          <p className="-mt-2 text-sm text-suave">Cada cardápio tem o seu tema. O link e o QR code continuam os mesmos.</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {([
              ["minimal", "Minimalista", "Branco e limpo, foto pequena", "#ffffff", "#111111"],
              ["delivery", "Delivery", "Jeito de app de pedidos", "#ffffff", "#1a1a1a"],
              ["vitrine", "Vitrine", "Fotos grandes, em mosaico", "#ffffff", "#161616"],
              ["gourmet", "Gourmet", "Letras finas e preços pontilhados", "#032b1a", "#fffdf4"],
              ["noturno", "Noturno", "Fundo escuro na cor da loja", "#2a1414", "#fbefe3"],
              ["bistro", "Bistrô", "Papel creme, tudo centralizado", "#F6F0E4", "#2b2118"],
            ] as [Estilo, string, string, string, string][]).map(([v, t, d, fundo, texto]) => {
              const sim = estiloDe(loja) === v;
              return (
                <button key={v} onClick={() => salvarLoja({ estilo: v })} aria-pressed={sim} className={`flex flex-col overflow-hidden rounded-2xl border-2 text-left transition ${sim ? "border-tinta" : "border-linha hover:border-suave"}`}>
                  <span className="flex h-[84px] w-full flex-col justify-center border-b border-linha px-3" style={{ background: fundo, color: texto }}><MiniTema estilo={v} cor={loja.cor} /></span>
                  <span className="w-full px-3 py-2">
                    <span className="flex items-center justify-between gap-2"><b className="text-sm">{t}</b>{sim && <Check className="size-4 shrink-0 text-green-600" />}</span>
                    <span className="block text-xs leading-snug text-suave">{d}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Bloco>

        <Bloco titulo="Marca">
          <div className="flex gap-4">
            <label className="relative grid size-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl text-4xl" style={{ background: loja.cor }}>
              {loja.logo ? <img src={loja.logo} alt="" className="size-full object-contain p-1" /> : loja.logoEmoji}
              <span className="absolute inset-x-0 bottom-0 bg-black/50 py-0.5 text-center text-[10px] font-bold text-white">{logo.enviando ? "Enviando…" : "Trocar logo"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => logo.enviar(e.target.files?.[0], 800, (url) => salvarLoja({ logo: url }), true)} />
            </label>
            <div className="flex-1 space-y-3">
              <Campo rotulo="Nome da loja"><input className={estiloInput} value={loja.nome} onChange={(e) => salvarLoja({ nome: e.target.value })} /></Campo>
              {loja.logo && <button onClick={() => salvarLoja({ logo: undefined })} className="text-sm text-suave underline">Usar emoji no lugar da logo</button>}
            </div>
          </div>
          <Dica>
            <b>Logo:</b> PNG com fundo transparente. Ideal <b>800 × 800 px</b> (quadrada) ou <b>1200 × 400 px</b> (deitada).
            {estiloDe(loja) === "gourmet" && " No Gourmet ela fica no canto de cima, à esquerda."} Arquivo de até {MAX_ORIGINAL_MB} MB; o Fomi reduz sozinho.
          </Dica>
          <Campo rotulo="Descrição curta"><input className={estiloInput} value={loja.descricao} onChange={(e) => salvarLoja({ descricao: e.target.value })} /></Campo>
          {estiloDe(loja) !== "gourmet" && <div>
            <p className="mb-2 text-sm font-semibold">Cor principal</p>
            <div className="flex flex-wrap items-center gap-2">
              {CORES.map((c) => (
                <button key={c} aria-label={c} onClick={() => salvarLoja({ cor: c })} className={`size-9 rounded-full ${loja.cor.toLowerCase() === c.toLowerCase() ? "ring-4 ring-black/20 ring-offset-2" : ""}`} style={{ background: c }} />
              ))}
              <label className="flex items-center gap-2 rounded-full border border-linha px-3 py-1.5 text-sm">
                Outra <input type="color" value={loja.cor} onChange={(e) => salvarLoja({ cor: e.target.value })} className="size-6 cursor-pointer rounded-full border-0 bg-transparent" />
              </label>
            </div>
          </div>}
          {estiloDe(loja) === "gourmet" && (() => {
            const pal = paletaGourmet(loja);
            return (
              <div>
                <p className="mb-2 text-sm font-semibold">Cores</p>
                <div className="flex flex-wrap gap-2">
                  {PALETAS_GOURMET.map(([nome, escura, destaque]) => {
                    const sim = pal.escura.toLowerCase() === escura && pal.destaque.toLowerCase() === destaque;
                    return (
                      <button key={nome} aria-pressed={sim} onClick={() => salvarLoja({ paleta: { escura, destaque } })}
                        className={`flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold ${sim ? "border-tinta ring-2 ring-tinta/20" : "border-linha"}`}>
                        <span className="flex size-7 overflow-hidden rounded-full ring-1 ring-black/10"><span className="w-1/2" style={{ background: escura }} /><span className="w-1/2" style={{ background: destaque }} /></span>
                        {nome}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-sm">
                  <label className="flex items-center gap-2 rounded-full border border-linha px-3 py-1.5">
                    Cor escura <input type="color" value={pal.escura} onChange={(e) => salvarLoja({ paleta: { ...pal, escura: e.target.value } })} className="size-6 cursor-pointer rounded-full border-0 bg-transparent" />
                  </label>
                  <label className="flex items-center gap-2 rounded-full border border-linha px-3 py-1.5">
                    Destaque <input type="color" value={pal.destaque} onChange={(e) => salvarLoja({ paleta: { ...pal, destaque: e.target.value } })} className="size-6 cursor-pointer rounded-full border-0 bg-transparent" />
                  </label>
                </div>
                <p className="mt-1.5 text-xs text-suave">A cor escura vai no topo, no rodapé e nos títulos. O destaque vai nos detalhes.</p>
              </div>
            );
          })()}
          <div>
            <p className="mb-2 text-sm font-semibold">{estiloDe(loja) === "gourmet" ? "Imagem de fundo do topo" : "Foto de capa"}</p>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-linha p-3">
              {loja.capa ? <img src={loja.capa} alt="" className="h-16 w-28 rounded-xl object-cover" /> : <ImagePlus className="size-6 text-suave" />}
              <span className="text-sm font-semibold">{capa.enviando ? "Enviando…" : "Enviar outra imagem"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => capa.enviar(e.target.files?.[0], 1920, (url) => salvarLoja({ capa: url }))} />
            </label>
            <Dica>
              Foto deitada, ideal <b>1920 × 1080 px</b> (mínimo 1400 px de largura), em JPG. Arquivo de até {MAX_ORIGINAL_MB} MB; o Fomi reduz sozinho.
              {estiloDe(loja) === "gourmet" ? " Ela fica atrás do nome da loja, escurecida, então prefira fotos do salão ou de pratos." : " No celular aparece a faixa do meio da foto."}
            </Dica>
            {(logo.erro || capa.erro) && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{logo.erro || capa.erro}</p>}
          </div>
        </Bloco>

        <Bloco titulo="Banners">
          <p className="-mt-2 text-sm text-suave">Para promoção, evento ou novidade. Tocar no banner pode abrir um prato, uma categoria ou um site. No plano Grátis, depois dos seus aparece uma propaganda do Fomi.</p>
          <EditarBanners rascunhar={setRascunho} loja={loja} salvarLoja={salvarLoja} categorias={categorias} produtos={produtos} />
        </Bloco>

        <Bloco titulo="Aparência">
          {estiloDe(loja) === "delivery" && <Campo rotulo="Como mostrar os produtos">
            <Opcoes valor={loja.tema.layout} mudar={(v) => tema({ layout: v })} opcoes={[["lista", "Lista com foto"], ["grade", "Grade"], ["destaque", "Fotos grandes"]]} />
          </Campo>}
          {estiloDe(loja) === "delivery" && <Campo rotulo="Fonte">
            <Opcoes valor={loja.tema.fonte} mudar={(v) => tema({ fonte: v })} opcoes={[["moderna", "Moderna"], ["classica", "Clássica"], ["arredondada", "Arredondada"]]} />
          </Campo>}
          <FonteMarca loja={loja} salvarLoja={salvarLoja} />
          {["gourmet", "delivery"].includes(estiloDe(loja)) && <>
          <Campo rotulo={estiloDe(loja) === "gourmet" ? "Fundo do cardápio" : "Fundo"}>
            <Opcoes valor={loja.tema.fundo} mudar={(v) => tema({ fundo: v })} opcoes={[["claro", "Claro"], ["creme", "Creme"], ["escuro", "Escuro"]]} />
          </Campo>
          <Campo rotulo={estiloDe(loja) === "gourmet" ? "Cantos das fotos" : "Cantos"}>
            <Opcoes valor={loja.tema.cantos} mudar={(v) => tema({ cantos: v })} opcoes={[["arredondado", "Arredondados"], ["reto", "Retos"]]} />
          </Campo>
          </>}
        </Bloco>

        <Bloco titulo="O que aparece no cardápio">
          {([
            ["grupo", "Pedido em grupo", "Clientes pedem juntos e a conta vem dividida (precisa dos pedidos ligados, no Pro)"],
            ["montaPraMim", "Monta pra mim", "Sugere um pedido por número de pessoas e orçamento (precisa dos pedidos ligados, no Pro)"],
            ["reels", "Modo reels", "Pratos em tela cheia, um por vez, deslizando como no Instagram"],
            ["assistente", "Assistente", "Responde dúvidas e recomenda pratos fazendo perguntas ao cliente"],
            ["destaques", "Os mais pedidos", "Carrossel com produtos marcados como “Mais pedido”"],
            ["busca", "Busca", "Campo para procurar produtos"],
          ] as [keyof Recursos, string, string][]).map(([k, t, d]) => (
            <label key={k} className="flex cursor-pointer items-center gap-3">
              <span className="flex-1"><b className="block text-sm">{t}</b><span className="text-sm text-suave">{d}</span></span>
              <input type="checkbox" className="peer sr-only" checked={loja.recursos[k]} onChange={() => recurso(k)} />
              <span className="h-6 w-10 rounded-full bg-linha p-0.5 transition peer-checked:bg-green-600 [&>span]:peer-checked:translate-x-4">
                <span className="block size-5 rounded-full bg-white shadow transition" />
              </span>
            </label>
          ))}
        </Bloco>

        <Bloco titulo="Funcionamento">
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Endereço"><input className={estiloInput} value={loja.endereco} onChange={(e) => salvarLoja({ endereco: e.target.value })} /></Campo>
            <Campo rotulo="WhatsApp da loja (com DDI)"><input className={estiloInput} value={loja.whatsapp} onChange={(e) => salvarLoja({ whatsapp: e.target.value.replace(/\D/g, "") })} /></Campo>
            <Campo rotulo="Tempo de entrega"><input className={estiloInput} value={loja.tempoEntrega} onChange={(e) => salvarLoja({ tempoEntrega: e.target.value })} /></Campo>
            <Campo rotulo="Taxa de entrega (R$)"><input inputMode="decimal" className={estiloInput} defaultValue={loja.taxaEntrega} onChange={(e) => salvarLoja({ taxaEntrega: num(e.target.value) })} /></Campo>
            <Campo rotulo="Pedido mínimo (R$)"><input inputMode="decimal" className={estiloInput} defaultValue={loja.pedidoMinimo} onChange={(e) => salvarLoja({ pedidoMinimo: num(e.target.value) })} /></Campo>
          </div>
          <div>
            <p className="text-sm font-semibold">O cliente vê no cardápio</p>
            <p className="mb-2 text-sm text-suave">Toque para mostrar ou esconder. Escondido, continua guardado aqui.</p>
            <div className="flex flex-wrap gap-2">
              {([["endereco", "Endereço"], ["whatsapp", "WhatsApp"], ["horario", "Horário"], ["tempoEntrega", "Tempo de entrega"], ["taxaEntrega", "Taxa de entrega"], ["pedidoMinimo", "Pedido mínimo"]] as [CampoVisivel, string][]).map(([c, t]) => {
                const sim = mostra(loja, c);
                return (
                  <button key={c} aria-pressed={sim} onClick={() => salvarLoja({ mostrar: { ...loja.mostrar, [c]: !sim } })}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${sim ? "border-tinta bg-tinta text-white" : "border-linha text-suave"}`}>
                    {sim ? <Eye className="size-4" /> : <EyeOff className="size-4" />} {t}
                  </button>
                );
              })}
            </div>
          </div>
          <HorarioSemana loja={loja} salvarLoja={salvarLoja} />
          <EditarInfo loja={loja} salvarLoja={salvarLoja} />
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={loja.aceitaRetirada} onChange={() => salvarLoja({ aceitaRetirada: !loja.aceitaRetirada })} /> Aceita retirada no local
          </label>
        </Bloco>
        </div>

        <div className={`sticky bottom-4 z-20 flex flex-wrap items-center gap-3 rounded-3xl p-4 shadow-xl transition ${editados.length ? "bg-tinta text-white" : "bg-white"}`}>
          <p className="flex-1 text-sm font-semibold">
            {editados.length ? "Você tem mudanças que ainda não estão no cardápio." : salvou ? <span className="flex items-center gap-1.5 text-green-700"><Check className="size-4" /> Salvo. Já está no cardápio.</span> : "Nenhuma mudança por salvar."}
          </p>
          {editados.length > 0 && <button onClick={descartar} className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-white/80 hover:text-white">Descartar</button>}
          <button onClick={salvar} disabled={!editados.length || logo.enviando || capa.enviando} className="rounded-2xl bg-[var(--destaque)] px-6 py-2.5 font-bold text-white disabled:bg-fundo disabled:text-suave">Salvar</button>
        </div>
      </div>

      {/* a prévia recebe o rascunho, não o que está salvo */}
      <PreviaCelular dados={{ loja: naPrevia }} className={`${rascunho ? "xl:z-[60] xl:[&_button]:shadow" : ""} xl:sticky xl:top-8 xl:h-[calc(100dvh-4rem)]`} />
    </div>
  );
}

const ORDEM = [1, 2, 3, 4, 5, 6, 0]; // segunda primeiro

/** Horário de funcionamento por dia da semana; liga o abrir e fechar sozinho. */
function HorarioSemana({ loja, salvarLoja }: { loja: Loja; salvarLoja: (x: Partial<Loja>) => void }) {
  const h: Horarios = loja.horarios ?? Array(7).fill(null);
  const salvar = (novo: Horarios) => salvarLoja({ horarios: novo, horario: resumoHorario(novo) });
  const mudar = (d: number, t: Turno | null) => salvar(h.map((x, i) => (i === d ? t : x)));
  const modelo = ORDEM.map((d) => h[d]).find(Boolean) ?? { abre: "18:00", fecha: "23:00" };
  return (
    <div className="space-y-3 rounded-2xl border border-linha p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className="text-sm">Horário de funcionamento</b>
        <button type="button" onClick={() => salvar(Array.from({ length: 7 }, () => ({ ...modelo })))} className="text-xs font-semibold text-suave underline hover:text-tinta">
          Copiar {modelo.abre} às {modelo.fecha} para todos os dias
        </button>
      </div>
      <ul className="divide-y divide-linha">
        {ORDEM.map((d) => {
          const t = h[d];
          return (
            <li key={d} className="flex flex-wrap items-center gap-3 py-2">
              <label className="flex w-28 items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={!!t} onChange={() => mudar(d, t ? null : { ...modelo })} /> {DIAS[d]}
              </label>
              {t ? (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <input type="time" aria-label={`${DIAS[d]}: abre`} className={`${estiloInput} w-32! py-1.5!`} value={t.abre} onChange={(e) => e.target.value && mudar(d, { ...t, abre: e.target.value })} />
                  às
                  <input type="time" aria-label={`${DIAS[d]}: fecha`} className={`${estiloInput} w-32! py-1.5!`} value={t.fecha} onChange={(e) => e.target.value && mudar(d, { ...t, fecha: e.target.value })} />
                  {t.fecha <= t.abre && <span className="text-xs text-suave">(passa da meia-noite)</span>}
                </span>
              ) : <span className="text-sm text-suave">Fechado</span>}
            </li>
          );
        })}
      </ul>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={!!loja.horarioAuto} onChange={() => salvarLoja({ horarioAuto: !loja.horarioAuto })} />
        <span>
          <b>Abrir e fechar sozinha neste horário</b>
          <span className="block text-suave">Fora do horário o cardápio mostra “Fechado · abre hoje às 18h”. O botão “Loja aberta” do menu continua servindo para pausar.</span>
        </span>
      </label>
      {loja.horarioAuto && !h.some(Boolean) && <p className="text-sm font-semibold text-red-600">Marque pelo menos um dia, senão a loja fica sempre fechada.</p>}
    </div>
  );
}

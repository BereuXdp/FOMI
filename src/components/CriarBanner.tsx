"use client";

import { ChevronLeft, ChevronRight, ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DestinoBanner, LugarBanner, linkRuim } from "@/components/DestinoBanner";
import { Campo, estiloInput } from "@/components/ui";
import { FONTES_SITE, MODELOS, desenharBanner, gerarBanner, modeloDe, type ArteBanner, type ModeloId } from "@/lib/arteBanner";
import { FONTES_GOOGLE, faceFonte } from "@/lib/fontes";
import { brl, novoId } from "@/lib/formato";
import { enviarImagem, useEnvioImagem } from "@/lib/imagem";
import type { Banner, Categoria, FonteLoja, Produto } from "@/lib/tipos";

const CORES = ["#D9342B", "#1A1A1A", "#FCC92B", "#1F4D3A", "#1F5FBF", "#7A2E8E", "#F2E8D8"];

function Desenho({ arte, aoDesenhar, rotulo }: { arte: ArteBanner; aoDesenhar?: (fotoOk: boolean, canvas: HTMLCanvasElement) => void; rotulo: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const avisar = useRef(aoDesenhar);
  avisar.current = aoDesenhar;
  const chave = JSON.stringify(arte);
  useEffect(() => {
    let vivo = true;
    const c = ref.current;
    if (c) desenharBanner(c, JSON.parse(chave), () => vivo).then((ok) => vivo && avisar.current?.(ok, c));
    return () => { vivo = false; };
  }, [chave]);
  return <canvas ref={ref} width={1200} height={600} role="img" aria-label={rotulo} className="block aspect-[2/1] w-full bg-fundo" />;
}

/** Fila que rola para o lado, com setas que só aparecem quando há mais para ver. */
function Fila({ nome, className, children }: { nome: string; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [lados, setLados] = useState({ antes: false, depois: false });
  const medir = () => {
    const t = ref.current;
    if (!t) return;
    const antes = t.scrollLeft > 4, depois = t.scrollLeft + t.clientWidth < t.scrollWidth - 4;
    setLados((l) => (l.antes === antes && l.depois === depois ? l : { antes, depois }));
  };
  useEffect(() => {
    const o = new ResizeObserver(medir);
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  useEffect(medir);
  const passar = (lado: number) => ref.current?.scrollBy({ left: lado * ref.current.clientWidth * 0.75, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const seta = "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-linha bg-white shadow-md hover:bg-fundo";
  return (
    <div className="relative">
      <div ref={ref} onScroll={medir} className={`sem-barra flex gap-2 overflow-x-auto ${className}`}>{children}</div>
      {lados.antes && <button type="button" aria-label={`${nome} anteriores`} onClick={() => passar(-1)} className={`${seta} -left-2`}><ChevronLeft className="size-5" /></button>}
      {lados.depois && <button type="button" aria-label={`Mais ${nome.toLowerCase()}`} onClick={() => passar(1)} className={`${seta} -right-2`}><ChevronRight className="size-5" /></button>}
    </div>
  );
}

/** O modelo já preenchido, com fotos do próprio cardápio quando houver. */
function arteInicial(id: ModeloId, produtos: Produto[]): ArteBanner {
  const { titulo, texto, selo, cor } = modeloDe(id);
  const fotos = produtos.filter((p) => p.foto && p.disponivel);
  return { modelo: id, titulo, texto, selo, cor, foto: fotos.length ? fotos[MODELOS.findIndex((m) => m.id === id) % fotos.length].foto! : "" };
}

/** Monta o banner a partir de um modelo e devolve ele pronto, já com a imagem enviada. */
export function CriarBanner({ inicial, produtos, categorias, fonteLoja, pronto, rascunhar }: {
  inicial?: Banner; produtos: Produto[]; categorias: Categoria[]; fonteLoja?: FonteLoja; pronto: (b: Banner) => void;
  /** o banner como está agora, para a prévia; null quando o editor fecha */
  rascunhar?: (b: Banner | null) => void;
}) {
  const [arte, setArte] = useState<ArteBanner>(() => inicial?.arte ?? arteInicial("promocao", produtos));
  const [link, setLink] = useState(inicial?.link ?? "");
  const [lugar, setLugar] = useState(inicial?.lugar);
  const [fotoOk, setFotoOk] = useState(true);
  const [id] = useState(() => inicial?.id ?? novoId());
  const [imagem, setImagem] = useState("");
  const mandar = useRef(rascunhar);
  mandar.current = rascunhar;
  useEffect(() => {
    if (imagem) mandar.current?.({ id, foto: imagem, titulo: arte.titulo, link: link || undefined, botao: inicial?.botao, lugar, foco: true });
  }, [id, imagem, arte.titulo, link, lugar, inicial?.botao]);
  useEffect(() => () => mandar.current?.(null), []);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const envio = useEnvioImagem();
  const mudar = (x: Partial<ArteBanner>) => setArte((a) => ({ ...a, ...x }));
  const m = modeloDe(arte.modelo);
  const comFoto = m.desenho !== "texto";

  // trocar de modelo mantém o que a pessoa já escreveu; o que ainda é do modelo antigo vem do novo
  const trocarModelo = (id: ModeloId) => setArte((a) => {
    const de = arteInicial(a.modelo, produtos), para = arteInicial(id, produtos);
    const troca = Object.fromEntries((["titulo", "texto", "selo", "cor", "foto"] as const).map((k) => [k, a[k] === de[k] ? para[k] : a[k]]));
    return { ...a, ...troca, modelo: id };
  });
  const escolherLink = (v: string) => {
    setLink(v);
    const p = v.startsWith("prato:") && produtos.find((x) => x.id === v.slice(6));
    if (p) mudar({ titulo: p.nome, ...(p.foto ? { foto: p.foto } : {}), ...(m.id === "preco" ? { selo: brl(p.preco) } : {}) });
  };
  const salvar = async () => {
    setSalvando(true);
    setErro("");
    try {
      const foto = await enviarImagem(await gerarBanner(arte), 1200);
      pronto({ ...inicial, id, foto, arte, lugar, titulo: [arte.selo, arte.titulo, arte.texto].map((t) => t.trim()).filter(Boolean).join(". "), link: link || undefined });
    } catch (e) {
      setErro(e instanceof Error && !/tainted|insecure/i.test(e.message) ? e.message : "Essa foto não pode ser usada no banner. Envie outra.");
      setSalvando(false);
    }
  };
  const fotos = [...new Map(produtos.filter((p) => p.foto).map((p) => [p.foto!, p])).values()].slice(0, 24);

  return (
    <form className="space-y-5 overflow-y-auto px-5 pb-5" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <div className="sticky top-0 z-10 -mx-5 bg-white px-5 py-3"><div className="mx-auto max-w-sm overflow-hidden rounded-2xl shadow-sm sm:max-w-md"><Desenho arte={arte} aoDesenhar={(ok, c) => { setFotoOk(ok); setImagem(c.toDataURL("image/jpeg", 0.85)); }} rotulo={`Prévia: ${arte.titulo}`} /></div></div>
      {!fotoOk && <p role="alert" className="text-sm font-semibold text-red-600">Não deu para usar essa foto. Escolha ou envie outra.</p>}

      <div>
        <p className="mb-2 text-sm font-semibold">Modelo</p>
        <Fila nome="Modelos" className="pb-1">
          {MODELOS.map((x) => (
            <button key={x.id} type="button" aria-pressed={arte.modelo === x.id} onClick={() => trocarModelo(x.id)} className={`w-36 flex-none overflow-hidden rounded-xl border-2 text-left ${arte.modelo === x.id ? "border-tinta" : "border-linha"}`}>
              <Desenho arte={arteInicial(x.id, produtos)} rotulo={`Modelo ${x.nome}`} />
              <span className="block truncate px-2 py-1.5 text-xs font-semibold">{x.nome}</span>
            </button>
          ))}
        </Fila>
      </div>

      <LugarBanner lugar={lugar} mudar={setLugar} />
      <DestinoBanner link={link} mudar={escolherLink} categorias={categorias} produtos={produtos} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Título"><input required className={estiloInput} maxLength={50} value={arte.titulo} onChange={(e) => mudar({ titulo: e.target.value })} /></Campo>
        <Campo rotulo="Texto menor"><input className={estiloInput} maxLength={70} value={arte.texto} onChange={(e) => mudar({ texto: e.target.value })} /></Campo>
        <Campo rotulo="Destaque (preço, NOVO…)"><input className={estiloInput} maxLength={18} value={arte.selo} placeholder="Opcional" onChange={(e) => mudar({ selo: e.target.value })} /></Campo>
        {(m.desenho !== "cheia" || !arte.foto) && (
          <div>
            <p className="mb-1.5 text-sm font-semibold">Cor de fundo</p>
            <div className="flex flex-wrap items-center gap-2">
              {CORES.map((c) => <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={arte.cor === c} onClick={() => mudar({ cor: c })} className={`size-9 rounded-full border border-linha ${arte.cor === c ? "ring-2 ring-tinta ring-offset-2" : ""}`} style={{ background: c }} />)}
              <input type="color" aria-label="Outra cor" value={arte.cor} onChange={(e) => mudar({ cor: e.target.value })} className="size-9 cursor-pointer rounded-lg border border-linha" />
            </div>
          </div>
        )}
      </div>

      <div>
        <style>{FONTES_GOOGLE.map(faceFonte).join("")}</style>
        <p className="mb-2 text-sm font-semibold">Fonte</p>
        <div className="flex flex-wrap gap-2">
          {([
            [undefined, "A do modelo", undefined],
            ...(fonteLoja?.url ? [[fonteLoja, `Da loja: ${fonteLoja.nome}`, "FonteDaLoja"]] : []),
            ...FONTES_SITE.map(([id, nome]) => [{ nome: id }, nome, `var(--f-${id})`]),
            ...FONTES_GOOGLE.map((n) => [{ nome: n }, n, `"${n}"`]),
          ] as [FonteLoja | undefined, string, string | undefined][]).map(([f, nome, familia]) => {
            const ligada = arte.fonte?.nome === f?.nome && arte.fonte?.url === f?.url;
            return (
              <button key={nome} type="button" aria-pressed={ligada} onClick={() => mudar({ fonte: f })} style={{ fontFamily: familia }} className={`max-w-full truncate rounded-full border px-3.5 py-2 text-sm ${ligada ? "border-tinta bg-tinta text-white" : "border-linha bg-white"}`}>{nome}</button>
            );
          })}
        </div>
      </div>

      {comFoto && (
        <div>
          <p className="mb-2 text-sm font-semibold">Foto</p>
          <Fila nome="Fotos" className="p-1">
            <label className="grid size-20 flex-none cursor-pointer place-items-center rounded-xl border-2 border-dashed border-linha text-center text-xs font-semibold">
              <span><ImagePlus className="mx-auto mb-1 size-5 text-suave" />{envio.enviando ? "Enviando" : "Enviar"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; envio.enviar(f, 1400, (foto) => mudar({ foto })); }} />
            </label>
            {fotos.map((p) => (
              <button key={p.foto} type="button" aria-label={`Usar a foto de ${p.nome}`} aria-pressed={arte.foto === p.foto} onClick={() => mudar({ foto: p.foto! })} className={`size-20 flex-none overflow-hidden rounded-xl ${arte.foto === p.foto ? "ring-2 ring-tinta ring-offset-2" : ""}`}>
                <img src={p.foto} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            ))}
          </Fila>
        </div>
      )}

      {(erro || envio.erro) && <p role="alert" className="text-sm font-semibold text-red-600">{erro || envio.erro}</p>}
      <div className="sticky -bottom-5 z-10 -mx-5 -mb-5 border-t border-linha bg-white px-5 py-3">
        <button disabled={salvando || envio.enviando || !arte.titulo.trim() || linkRuim(link)} className="w-full rounded-2xl bg-tinta py-3 font-bold text-white disabled:opacity-40">{salvando ? "Montando…" : inicial ? "Atualizar banner" : "Usar este banner"}</button>
      </div>
    </form>
  );
}

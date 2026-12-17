"use client";

import { ArrowLeft, Download, ImagePlus, Trash2 } from "lucide-react";
import Link from "next/link";
import QR from "qrcode";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { TrocarCardapio } from "@/components/Cardapios";
import { PALETAS_GOURMET, paletaGourmet } from "@/components/cardapio/Gourmet";
import { Campo, estiloInput } from "@/components/ui";
import { Icone, etiquetasDa } from "@/lib/etiquetas";
import { FONTES_GOOGLE, familiaFonte, useFonteLoja } from "@/lib/fontes";
import { fone, naCategoria } from "@/lib/formato";
import { resumoHorario } from "@/lib/horario";
import { useEnvioImagem } from "@/lib/imagem";
import { useLoja } from "@/lib/store";
import type { Categoria, Loja, OpcoesPdf, PartePdf, Produto } from "@/lib/tipos";

const CREME = "#fffdf4";

const PARTES: [PartePdf, string, boolean][] = [
  ["capa", "Capa com logo e nome", true],
  ["historia", "Nossa história", true],
  ["apresentacao", "Apresentação (chef, dono…)", true],
  ["paginaPorCategoria", "Cada categoria numa página", true],
  ["fotoSecao", "Página de foto antes de cada categoria", false],
  ["fotoPrato", "Foto pequena de cada prato", false],
  ["descricao", "Descrição dos pratos", true],
  ["codigo", "Código dos pratos", false],
  ["selos", "Selos (vegano, sem glúten…) e legenda", true],
  ["contato", "Última página com QR code e contato", true],
];

// as cores vão para dentro de um <style>: só aceita #rrggbb
const cor = (c: string | undefined, padrao: string) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : padrao);

function opcoesDa(loja: Loja): OpcoesPdf {
  const p = loja.pdf ?? {};
  const pal = paletaGourmet(loja);
  return {
    fundo: cor(p.fundo, CREME),
    escura: cor(p.escura, pal.escura),
    destaque: cor(p.destaque, pal.destaque),
    fonte: p.fonte ?? "",
    colunas: p.colunas ?? 2,
    fora: p.fora ?? [],
    rodape: p.rodape ?? "Valores em reais (R$).",
    mostrar: Object.fromEntries(PARTES.map(([k, , padrao]) => [k, p.mostrar?.[k] ?? padrao])),
  };
}

// 58 em vez de R$ 58,00, como nos cardápios impressos
const valor = (v: number) => (v % 1 ? v.toFixed(2).replace(".", ",") : String(v));

/** As páginas A4 do cardápio. Na tela vira a prévia; na impressão, o PDF. */
function Folhas({ loja, categorias, produtos, op, qr }: { loja: Loja; categorias: Categoria[]; produtos: Produto[]; op: OpcoesPdf; qr: string }) {
  const m = op.mostrar;
  const titulo = { fontFamily: op.fonte ? `"${op.fonte}"` : loja.fonte ? `"${familiaFonte(loja.fonte)}"` : "var(--f-classica), Georgia, serif" };
  const secoes = categorias
    .filter((c) => !op.fora.includes(c.id))
    .map((c) => ({ c, itens: produtos.filter((p) => p.disponivel && naCategoria(p, c.id)) }))
    .filter((s) => s.itens.length);
  const etiquetas = etiquetasDa(loja);
  // a foto antes de cada categoria já separa as categorias em páginas
  const grupos = m.paginaPorCategoria || m.fotoSecao ? secoes.map((s) => [s]) : [secoes];
  const { historia: h, apresentacao: a } = loja;
  const temHistoria = m.historia && !!h?.texto.trim();
  const temApresentacao = m.apresentacao && !!a?.nome.trim();

  // legenda só com os selos que aparecem na página
  const Rodape = ({ g }: { g: typeof secoes }) => {
    const usadas = m.selos ? etiquetas.filter((e) => g.some((s) => s.itens.some((p) => p.tags.includes(e.id)))) : [];
    return usadas.length || op.rodape ? (
      <footer className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-[8pt] uppercase tracking-wider" style={{ borderColor: op.destaque }}>
        {usadas.map((e) => <span key={e.id} className="inline-flex items-center gap-1"><Icone nome={e.icone} className="size-3" /> {e.nome}</span>)}
        {op.rodape && <span className="ml-auto opacity-70">{op.rodape}</span>}
      </footer>
    ) : null;
  };

  const grade = (lista: Produto[], extra = "") => (
    <div className={`grid gap-x-[10mm] gap-y-[6mm] ${op.colunas === 2 ? "grid-cols-2" : ""} ${extra}`}>
      {lista.map((p) => (
        <article key={p.id} className="flex break-inside-avoid gap-3">
          {m.fotoPrato && p.foto && <img src={p.foto} alt="" className="size-[18mm] shrink-0 rounded object-cover" />}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <h3 className="flex-1 text-[13pt] leading-snug" style={titulo}>
                {m.codigo && p.codigo && <span className="mr-1.5 font-sans text-[8pt] opacity-60">{p.codigo}</span>}
                {p.nome}
              </h3>
              {p.preco > 0 && <b className="text-[13pt]">{valor(p.preco)}</b>}
            </div>
            {m.descricao && p.descricao && <p className="mt-0.5 text-[8.5pt] leading-snug opacity-75">{p.descricao}</p>}
            {m.selos && p.tags.length > 0 && (
              <p className="mt-1 flex gap-1.5">
                {p.tags.map((t) => { const e = etiquetas.find((x) => x.id === t); return e ? <span key={t} title={e.nome}><Icone nome={e.icone} className="size-3" /></span> : null; })}
              </p>
            )}
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div className="pdf-folhas" style={{ "--pdf-fundo": op.fundo, color: op.escura, fontFamily: "var(--f-moderna), system-ui, sans-serif" } as React.CSSProperties}>
      {m.capa && (
        <section className="pdf-folha items-center justify-center text-center" style={{ background: op.escura, color: op.fundo }}>
          {loja.capa && <img src={loja.capa} alt="" className="absolute inset-x-0 top-0 h-[55%] w-full object-cover" />}
          <div className={`relative flex flex-col items-center ${loja.capa ? "mt-[120mm]" : ""}`}>
            {loja.logo ? <img src={loja.logo} alt="" className="mb-8 max-h-[45mm] max-w-[90mm] object-contain" /> : <span className="mb-6 text-[48pt]">{loja.logoEmoji}</span>}
            <h1 className="text-[44pt] leading-none" style={titulo}>{loja.nome}</h1>
            <span className="my-6 block h-px w-24" style={{ background: op.destaque }} />
            {loja.descricao && <p className="max-w-[130mm] text-[12pt] opacity-85">{loja.descricao}</p>}
            <p className="mt-8 text-[10pt] uppercase tracking-[0.3em]" style={{ color: op.destaque }}>Cardápio</p>
          </div>
        </section>
      )}

      {(temHistoria || temApresentacao) && (
        <section className="pdf-folha !p-0">
          {temHistoria && (
            <div className={`flex gap-[10mm] p-[15mm] ${h!.foto ? "" : "flex-col"}`}>
              {h!.foto && <img src={h!.foto} alt="" className="h-[120mm] w-[85mm] shrink-0 object-cover" />}
              <div>
                <h2 className="mb-5 text-[28pt] leading-none" style={titulo}>Nossa história</h2>
                <p className="whitespace-pre-line text-[11pt] leading-relaxed">{h!.texto}</p>
              </div>
            </div>
          )}
          {temApresentacao && (
            <div className="mt-auto flex items-center gap-[10mm] p-[15mm]" style={{ background: op.escura, color: op.fundo }}>
              {a!.foto && <img src={a!.foto} alt="" className="size-[70mm] shrink-0 rounded-full object-cover" />}
              <div>
                <h2 className="text-[30pt] leading-tight" style={titulo}>{a!.nome}</h2>
                {a!.cargo && <p className="mb-4 mt-1 text-[12pt] uppercase tracking-widest" style={{ color: op.destaque }}>{a!.cargo}</p>}
                <p className="whitespace-pre-line text-[10pt] leading-relaxed opacity-85">{a!.texto}</p>
              </div>
            </div>
          )}
        </section>
      )}

      {grupos.map((g, gi) => (
        <div key={gi} className="contents">
          {m.fotoSecao && g.map(({ c, itens }) => {
            const p = itens.find((i) => i.foto);
            return p ? (
              <section key={"f" + c.id} className="pdf-folha">
                <img src={p.foto} alt="" className="h-[245mm] w-full object-cover" />
                <p className="mt-3 text-center text-[10pt] italic opacity-70">{p.nome}</p>
              </section>
            ) : null;
          })}
          <section className="pdf-folha">
            {g.map(({ c, itens }) => (
              <div key={c.id} className="mb-[10mm]">
                {/* título preso à primeira linha de pratos: não fica sozinho no fim da página */}
                <div className="break-inside-avoid">
                  <h2 className="text-[34pt] leading-none" style={titulo}>{c.nome}</h2>
                  <span className="mb-[8mm] mt-3 block h-[2px] w-[40mm]" style={{ background: op.destaque }} />
                  {grade(itens.slice(0, op.colunas))}
                </div>
                {itens.length > op.colunas && grade(itens.slice(op.colunas), "mt-[6mm]")}
              </div>
            ))}
            <Rodape g={g} />
          </section>
        </div>
      ))}

      {m.contato && (
        <section className="pdf-folha items-center justify-center text-center">
          <h2 className="text-[30pt]" style={titulo}>Veja também no celular</h2>
          <p className="mb-8 mt-2 text-[11pt] opacity-75">Aponte a câmera para o QR code e abra o cardápio com fotos.</p>
          {qr && <img src={qr} alt="QR code do cardápio" className="size-[60mm] rounded-lg" />}
          <div className="mt-10 space-y-1.5 text-[11pt]">
            {loja.endereco && <p>{loja.endereco}</p>}
            {loja.whatsapp && <p>WhatsApp {fone(loja.whatsapp)}</p>}
            {loja.horarioAuto && loja.horarios && <p>{resumoHorario(loja.horarios)}</p>}
          </div>
        </section>
      )}
    </div>
  );
}

function Interruptor({ sim, mudar, children }: { sim: boolean; mudar: () => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-sm">
      {children}
      <input type="checkbox" checked={sim} onChange={mudar} className="size-5 accent-[var(--destaque)]" />
    </label>
  );
}

function FotoCampo({ url, mudar, rotulo }: { url?: string; mudar: (u?: string) => void; rotulo: string }) {
  const envio = useEnvioImagem();
  return (
    <div className="flex items-center gap-3">
      {url ? <img src={url} alt="" className="size-16 rounded-xl object-cover" /> : <span className="grid size-16 place-items-center rounded-xl bg-fundo text-suave"><ImagePlus className="size-5" /></span>}
      <label className="cursor-pointer rounded-xl border border-linha bg-white px-3.5 py-2 text-sm font-semibold">
        {envio.enviando ? "Enviando…" : url ? "Trocar foto" : rotulo}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => envio.enviar(e.target.files?.[0], 1600, mudar)} />
      </label>
      {url && <button onClick={() => mudar(undefined)} aria-label="Tirar a foto" className="p-2 text-suave"><Trash2 className="size-4" /></button>}
      {envio.erro && <p className="text-sm text-red-600">{envio.erro}</p>}
    </div>
  );
}

const Bloco = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <section className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
    <h2 className="font-bold">{titulo}</h2>
    {children}
  </section>
);

export default function ExportarPdf() {
  const { loja, categorias, produtos, salvarLoja } = useLoja();
  const op = opcoesDa(loja);
  const mudar = (x: Partial<OpcoesPdf>) => salvarLoja({ pdf: { ...op, ...x } });
  const h = loja.historia ?? { texto: "" };
  const a = loja.apresentacao ?? { nome: "", cargo: "", texto: "" };
  useFonteLoja(op.fonte ? { nome: op.fonte } : loja.fonte);

  const [qr, setQr] = useState("");
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    setMontado(true);
        // sempre escuro no branco: QR claro no escuro muita câmera não lê
    QR.toDataURL(`${location.origin}/loja/${loja.slug}`, { margin: 2, width: 600, color: { dark: "#1a1a1a", light: "#ffffff" } }).then(setQr);
  }, [loja.slug]);

  const baixar = () => {
    // o nome do arquivo salvo vem do título da página
    const antes = document.title;
    document.title = `Cardápio ${loja.nome}`;
    print();
    document.title = antes;
  };

  const folhas = <Folhas loja={loja} categorias={categorias} produtos={produtos} op={op} qr={qr} />;
  const vazio = !produtos.some((p) => p.disponivel);

  return (
    <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
      {/* A4 sem margem (as margens ficam dentro de cada folha); o fundo do papel segue a cor escolhida */}
      <style>{`@page{size:A4;margin:0}@media print{html,body{background:${op.fundo}!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}`}</style>
      <div className="space-y-5">
        <div>
          <Link href="/painel/cardapio" className="inline-flex items-center gap-1 text-sm font-semibold text-suave"><ArrowLeft className="size-4" /> Cardápio</Link>
          <h1 className="font-display text-3xl font-extrabold">Cardápio em PDF</h1>
          <p className="text-suave">Monte o cardápio para imprimir ou mandar por WhatsApp. Tudo que você muda aparece na prévia.</p>
          <TrocarCardapio rotulo="Exportando:" className="mt-3" />
        </div>

        <button onClick={baixar} disabled={vazio} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-tinta py-3.5 font-bold text-white disabled:opacity-40">
          <Download className="size-5" /> Baixar PDF
        </button>
        <p className="-mt-3 text-xs text-suave">Na janela que abrir, escolha <b>Salvar como PDF</b> no lugar da impressora.</p>

        <Bloco titulo="Cores">
          <div className="flex flex-wrap gap-2">
            {PALETAS_GOURMET.map(([nome, escura, destaque]) => {
              const sim = op.escura === escura && op.destaque === destaque;
              return (
                <button key={nome} onClick={() => mudar({ escura, destaque })} aria-pressed={sim} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${sim ? "border-tinta" : "border-linha"}`}>
                  <span className="flex"><span className="size-4 rounded-full" style={{ background: escura }} /><span className="-ml-1 size-4 rounded-full" style={{ background: destaque }} /></span>
                  {nome}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            {([["fundo", "Fundo"], ["escura", "Texto"], ["destaque", "Detalhes"]] as const).map(([k, t]) => (
              <label key={k} className="flex items-center gap-2">
                <input type="color" value={op[k]} onChange={(e) => mudar({ [k]: e.target.value })} className="size-7 cursor-pointer rounded-full border-0 bg-transparent" /> {t}
              </label>
            ))}
            <button onClick={() => mudar({ fundo: op.fundo === CREME ? "#ffffff" : CREME })} className="text-suave underline">Fundo {op.fundo === CREME ? "branco" : "creme"}</button>
          </div>
        </Bloco>

        <Bloco titulo="Fonte dos títulos">
          <select value={op.fonte} onChange={(e) => mudar({ fonte: e.target.value })} className={estiloInput}>
            <option value="">{loja.fonte ? `A da loja (${loja.fonte.url ? "fonte enviada" : loja.fonte.nome})` : "Clássica"}</option>
            {FONTES_GOOGLE.map((f) => <option key={f}>{f}</option>)}
          </select>
        </Bloco>

        <Bloco titulo="O que aparece">
          <div className="divide-y divide-linha">
            {PARTES.map(([k, t]) => (
              <Interruptor key={k} sim={!!op.mostrar[k]} mudar={() => mudar({ mostrar: { ...op.mostrar, [k]: !op.mostrar[k] } })}>{t}</Interruptor>
            ))}
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold">
            Pratos em
            {([1, 2] as const).map((n) => (
              <button key={n} onClick={() => mudar({ colunas: n })} aria-pressed={op.colunas === n} className={`rounded-xl border px-3 py-1.5 ${op.colunas === n ? "border-tinta bg-tinta text-white" : "border-linha"}`}>{n} coluna{n > 1 && "s"}</button>
            ))}
          </div>
          <Campo rotulo="Texto do rodapé">
            <input value={op.rodape} onChange={(e) => mudar({ rodape: e.target.value })} placeholder="Ex.: Taxa de serviço de 10% não inclusa." className={estiloInput} />
          </Campo>
        </Bloco>

        {categorias.length > 0 && (
          <Bloco titulo="Categorias">
            <div className="divide-y divide-linha">
              {categorias.map((c) => (
                <Interruptor key={c.id} sim={!op.fora.includes(c.id)} mudar={() => mudar({ fora: op.fora.includes(c.id) ? op.fora.filter((x) => x !== c.id) : [...op.fora, c.id] })}>{c.nome}</Interruptor>
              ))}
            </div>
          </Bloco>
        )}

        <Bloco titulo="Nossa história">
          <textarea value={h.texto} onChange={(e) => salvarLoja({ historia: { ...h, texto: e.target.value } })} rows={6} placeholder="Como o restaurante começou, o que inspira a cozinha, o que torna a casa especial…" aria-label="História do restaurante" className={estiloInput} />
          <FotoCampo url={h.foto} mudar={(foto) => salvarLoja({ historia: { ...h, foto } })} rotulo="Foto da casa" />
        </Bloco>

        <Bloco titulo="Apresentação">
          <p className="-mt-1 text-sm text-suave">Apresente o chef, o dono ou a família por trás da cozinha.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Nome"><input value={a.nome} onChange={(e) => salvarLoja({ apresentacao: { ...a, nome: e.target.value } })} placeholder="Ex.: Maria Souza" className={estiloInput} /></Campo>
            <Campo rotulo="Cargo"><input value={a.cargo} onChange={(e) => salvarLoja({ apresentacao: { ...a, cargo: e.target.value } })} placeholder="Ex.: Chef executiva" className={estiloInput} /></Campo>
          </div>
          <textarea value={a.texto} onChange={(e) => salvarLoja({ apresentacao: { ...a, texto: e.target.value } })} rows={3} placeholder="Algumas linhas sobre a pessoa." aria-label="Texto da apresentação" className={estiloInput} />
          <FotoCampo url={a.foto} mudar={(foto) => salvarLoja({ apresentacao: { ...a, foto } })} rotulo="Foto da pessoa" />
        </Bloco>
      </div>

      <div className="min-w-0">
        <p className="mb-2 text-sm font-semibold text-suave">Prévia (folhas A4)</p>
        {vazio ? (
          <p className="rounded-3xl bg-white p-8 text-center text-suave">Cadastre pratos no cardápio para montar o PDF.</p>
        ) : (
          <div className="pdf-previa sem-barra max-h-[calc(100dvh-8rem)] overflow-auto rounded-3xl bg-black/5 p-4 xl:sticky xl:top-8">{folhas}</div>
        )}
      </div>
      {/* cópia só para a impressão, fora do painel (menu e opções não saem no PDF) */}
      {montado && createPortal(<div className="so-impressao">{folhas}</div>, document.body)}
    </div>
  );
}

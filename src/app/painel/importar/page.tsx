"use client";

import { AlertTriangle, ClipboardPaste, Download, FileSpreadsheet, FileText, FileUp, ImagePlus, Images, Loader2, Store, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { estiloInput, useDialogo } from "@/components/ui";
import { brl } from "@/lib/formato";
import { enviarImagem } from "@/lib/imagem";
import { type LinhaImportada, casarFoto, paraProdutos } from "@/lib/importar";
import { baixarModelo, lerArquivo, lerTextoColado } from "@/lib/leitores";
import { useLoja } from "@/lib/store";

type Fonte = "arquivo" | "colar";

export default function Importar() {
  const router = useRouter();
  const { importar, produtos, categorias } = useLoja();
  const [fonte, setFonte] = useState<Fonte>("arquivo");
  const [linhas, setLinhas] = useState<LinhaImportada[] | null>(null);
  const [bruto, setBruto] = useState("");
  const [status, setStatus] = useState<{ t: string; pct?: number } | null>(null);
  const [erro, setErro] = useState("");
  const [colado, setColado] = useState("");
  const [modo, setModo] = useState<"somar" | "substituir">("somar");
  const [arrastando, setArrastando] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { confirmar: confirmarDialogo, dialogo } = useDialogo();
  const [enviando, setEnviando] = useState<Record<string, boolean>>({});
  const [avisoFotos, setAvisoFotos] = useState("");
  const subindo = Object.values(enviando).filter(Boolean).length;

  const rodar = async (fn: () => Promise<LinhaImportada[] | void>) => {
    setErro(""); setStatus({ t: "Lendo…" });
    try {
      const r = await fn();
      if (r) {
        if (!r.length) setErro("Não encontrei produtos com preço. Confira o arquivo ou tente colar o texto.");
        setLinhas(r);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não consegui ler esse arquivo.");
    } finally {
      setStatus(null);
    }
  };

  const arquivo = (f?: File) =>
    f &&
    rodar(async () => {
      const r = await lerArquivo(f, (t, pct) => setStatus({ t, pct }));
      if (r.tipo === "backup") {
        if (await confirmarDialogo("Restaurar backup?", `O backup tem ${r.produtos.length} produtos e vai substituir o cardápio atual.`, "Substituir")) {
          importar(r.categorias, r.produtos, "substituir");
          router.push("/painel/cardapio");
        }
        return;
      }
      setBruto(r.textoBruto ?? "");
      return r.linhas;
    });

  const m = (id: string, x: Partial<LinhaImportada>) => setLinhas((ls) => ls!.map((l) => (l.id === id ? { ...l, ...x } : l)));
  const incluidas = linhas?.filter((l) => l.incluir) ?? [];

  /** Sobe a foto para o servidor e liga ao produto da linha. */
  const fotoDe = async (id: string, f?: File) => {
    if (!f) return;
    setEnviando((e) => ({ ...e, [id]: true }));
    try {
      const url = await enviarImagem(f, 900);
      m(id, { foto: url });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não consegui enviar a foto.");
    }
    setEnviando((e) => ({ ...e, [id]: false }));
  };

  /** Várias fotos de uma vez: cada arquivo vai para o prato com o mesmo nome (bacon-duplo.jpg → Bacon Duplo). */
  const variasFotos = async (lista: FileList | null) => {
    if (!lista?.length || !linhas) return;
    const usados = new Set<string>();
    const pares: [string, File][] = [];
    const sobra: string[] = [];
    for (const f of [...lista]) {
      const alvo = casarFoto(f.name, linhas.filter((l) => !usados.has(l.id)));
      if (alvo) { usados.add(alvo.id); pares.push([alvo.id, f]); } else sobra.push(f.name);
    }
    setAvisoFotos(`${pares.length} foto${pares.length === 1 ? "" : "s"} ligada${pares.length === 1 ? "" : "s"} aos pratos.${sobra.length ? ` Não achei o prato de: ${sobra.join(", ")}. Coloque essas pelo botão da linha.` : ""}`);
    // 3 de cada vez para não travar a internet do celular
    for (let i = 0; i < pares.length; i += 3) await Promise.all(pares.slice(i, i + 3).map(([id, f]) => fotoDe(id, f)));
  };
  const semPreco = incluidas.filter((l) => !l.preco).length;
  const catsNovas = [...new Set(incluidas.map((l) => l.categoria))];

  const confirmar = () => {
    const { categorias: c, produtos: p } = paraProdutos(linhas!);
    importar(c, p, modo);
    router.push("/painel/cardapio");
  };

  const baixarBackup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ categorias, produtos }, null, 2)], { type: "application/json" }));
    a.download = "backup-cardapio.json";
    a.click();
  };

  // ------------------------------------------------------------------ revisão
  if (linhas?.length)
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-extrabold">Revise antes de importar</h1>
            <p className="text-suave">{incluidas.length} produtos em {catsNovas.length} categorias. Clique em qualquer campo para corrigir.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-full bg-tinta px-4 py-2 text-sm font-semibold text-white">
              <Images className="size-4" /> Adicionar várias fotos
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { variasFotos(e.target.files); e.target.value = ""; }} />
            </label>
            <button onClick={() => { setLinhas(null); setBruto(""); setAvisoFotos(""); }} className="rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold">Começar de novo</button>
          </div>
        </div>

        <p className="rounded-2xl bg-white px-4 py-3 text-sm text-suave shadow-sm">
          <b className="text-tinta">Fotos:</b> clique no quadrado ao lado de cada prato, ou use <b className="text-tinta">Adicionar várias fotos</b> e escolha todas de uma vez.
          Se o arquivo tiver o nome do prato (ex.: <code>bacon-duplo.jpg</code>), ele vai sozinho para o prato certo.
          {avisoFotos && <span className="mt-1 block font-semibold text-tinta">{avisoFotos}</span>}
        </p>

        {semPreco > 0 && (
          <p className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertTriangle className="size-4 shrink-0" /> {semPreco} produto(s) sem preço. Eles entram como “Esgotado” até você colocar o preço.
          </p>
        )}

        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-linha text-left text-xs uppercase text-suave">
              <tr>
                <th className="w-10 p-3"><input type="checkbox" checked={incluidas.length === linhas.length} onChange={(e) => setLinhas(linhas.map((l) => ({ ...l, incluir: e.target.checked })))} aria-label="Marcar todos" /></th>
                <th className="w-16 p-3">Foto</th>
                <th className="w-24 p-3">Código</th>
                <th className="p-3">Categoria</th>
                <th className="p-3">Nome</th>
                <th className="p-3">Descrição</th>
                <th className="w-28 p-3">Preço</th>
                <th className="w-10 p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {linhas.map((l) => (
                <tr key={l.id} className={l.incluir ? "" : "opacity-40"}>
                  <td className="p-3"><input type="checkbox" checked={l.incluir} onChange={() => m(l.id, { incluir: !l.incluir })} aria-label={`Incluir ${l.nome}`} /></td>
                  <td className="p-1.5">
                    <div className="relative size-12">
                      <label className="grid size-12 cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed border-linha hover:border-tinta" title="Escolher foto">
                        {enviando[l.id] ? <Loader2 className="size-4 animate-spin text-suave" /> : l.foto ? <img src={l.foto} alt="" className="size-full object-cover" /> : <ImagePlus className="size-4 text-suave" />}
                        <input type="file" accept="image/*" className="sr-only" aria-label={`Foto de ${l.nome}`} onChange={(e) => { fotoDe(l.id, e.target.files?.[0]); e.target.value = ""; }} />
                      </label>
                      {l.foto && !enviando[l.id] && (
                        <button onClick={() => m(l.id, { foto: undefined })} aria-label={`Tirar a foto de ${l.nome}`} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-tinta text-white"><X className="size-3" /></button>
                      )}
                    </div>
                  </td>
                  <td className="p-1.5"><input className="w-full rounded-lg px-2 py-1.5 font-mono text-xs tabular-nums hover:bg-fundo focus:bg-fundo focus:outline-none" value={l.codigo} placeholder="—" aria-label={`Código de ${l.nome}`} onChange={(e) => m(l.id, { codigo: e.target.value })} /></td>
                  <td className="p-1.5"><input className="w-full rounded-lg px-2 py-1.5 hover:bg-fundo focus:bg-fundo focus:outline-none" value={l.categoria} onChange={(e) => m(l.id, { categoria: e.target.value })} /></td>
                  <td className="p-1.5"><input className="w-full rounded-lg px-2 py-1.5 font-semibold hover:bg-fundo focus:bg-fundo focus:outline-none" value={l.nome} onChange={(e) => m(l.id, { nome: e.target.value })} /></td>
                  <td className="p-1.5"><input className="w-full rounded-lg px-2 py-1.5 text-suave hover:bg-fundo focus:bg-fundo focus:outline-none" value={l.descricao} placeholder="—" onChange={(e) => m(l.id, { descricao: e.target.value })} /></td>
                  <td className="p-1.5">
                    <input
                      className={`w-full rounded-lg px-2 py-1.5 tabular-nums hover:bg-fundo focus:bg-fundo focus:outline-none ${l.preco ? "" : "bg-amber-50"}`}
                      defaultValue={l.preco ? l.preco.toFixed(2).replace(".", ",") : ""}
                      placeholder="0,00"
                      inputMode="decimal"
                      onChange={(e) => m(l.id, { preco: Number(e.target.value.replace(",", ".")) || 0 })}
                    />
                    {l.precosExtras.length > 0 && <span className="block px-2 text-[11px] text-suave">+ tamanhos: {l.precosExtras.map(brl).join(" · ")}</span>}
                    {!!l.complementos?.length && <span className="block px-2 text-[11px] text-suave" title={l.complementos.map((g) => g.nome).join(", ")}>+ {l.complementos.length} grupo(s) de complementos</span>}
                  </td>
                  <td className="p-1.5"><button onClick={() => setLinhas(linhas.filter((x) => x.id !== l.id))} aria-label="Tirar da lista" className="grid size-8 place-items-center rounded-full text-suave hover:text-red-600"><Trash2 className="size-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {bruto && (
          <details className="rounded-2xl bg-white p-4 text-sm shadow-sm">
            <summary className="cursor-pointer font-semibold">Ver o texto que foi lido do arquivo</summary>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-xs text-suave">{bruto}</pre>
          </details>
        )}

        <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-3xl bg-tinta p-4 text-white shadow-xl">
          <div className="flex gap-1 rounded-full bg-white/10 p-1 text-sm">
            {([["somar", "Somar ao cardápio atual"], ["substituir", "Substituir o cardápio"]] as const).map(([v, t]) => (
              <button key={v} onClick={() => setModo(v)} className={`rounded-full px-3 py-1.5 font-semibold ${modo === v ? "bg-white text-tinta" : ""}`}>{t}</button>
            ))}
          </div>
          {subindo > 0 && <span className="ml-auto flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" /> Enviando {subindo} foto{subindo === 1 ? "" : "s"}…</span>}
          <button onClick={confirmar} disabled={!incluidas.length || subindo > 0} className={`${subindo ? "" : "ml-auto"} rounded-2xl bg-[#E8590C] px-6 py-3 font-bold disabled:opacity-40`}>
            Importar {incluidas.length} produtos{incluidas.some((l) => l.foto) ? ` (${incluidas.filter((l) => l.foto).length} com foto)` : ""}
          </button>
        </div>
      </div>
    );

  // ------------------------------------------------------------------ escolha da fonte
  const Aba = ({ v, icone: Icone, t }: { v: Fonte; icone: React.ElementType; t: string }) => (
    <button
      role="tab"
      aria-selected={fonte === v}
      onClick={() => { setFonte(v); setErro(""); }}
      className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${fonte === v ? "bg-tinta text-white shadow" : "text-suave hover:text-tinta"}`}
    >
      <Icone className="size-4" /> {t}
    </button>
  );
  const PASSOS = [
    ["Envie o cardápio", "Planilha, PDF, Word ou o texto que você já usa."],
    ["Revise e ponha as fotos", "Corrija o que precisar e coloque as fotos de uma vez."],
    ["Importe", "Some ao cardápio atual ou troque tudo."],
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold">Importar cardápio</h1>
        <p className="text-suave">Traga o cardápio que você já tem, sem digitar prato por prato. Nada vai para o ar antes de você revisar.</p>
      </div>

      <ol className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        {PASSOS.map(([t, d], n) => (
          <li key={t} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm sm:items-start sm:p-4">
            <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${n === 0 ? "bg-[#E8590C] text-white" : "bg-fundo text-suave"}`}>{n + 1}</span>
            <span><b className="block text-sm">{t}</b><span className="hidden text-sm text-suave sm:block">{d}</span></span>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <div role="tablist" className="flex gap-1 rounded-full bg-white p-1 shadow-sm">
            <Aba v="arquivo" icone={FileUp} t="Enviar arquivo" />
            <Aba v="colar" icone={ClipboardPaste} t="Colar texto" />
          </div>

          {fonte === "arquivo" && (
            <>
              <button
                onClick={() => input.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
                onDragLeave={() => setArrastando(false)}
                onDrop={(e) => { e.preventDefault(); setArrastando(false); arquivo(e.dataTransfer.files[0]); }}
                disabled={!!status}
                className={`grid min-h-72 w-full place-items-center gap-3 rounded-3xl border-2 border-dashed p-10 text-center transition ${arrastando ? "border-[#E8590C] bg-orange-50" : "border-linha bg-white hover:border-tinta/30"}`}
              >
                {status ? (
                  <>
                    <Loader2 className="size-10 animate-spin text-[#E8590C]" />
                    <p className="font-semibold">{status.t}</p>
                    {status.pct !== undefined && (
                      <span className="h-2 w-64 overflow-hidden rounded-full bg-linha"><span className="block h-full bg-[#E8590C] transition-all" style={{ width: `${Math.round(status.pct * 100)}%` }} /></span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="grid size-16 place-items-center rounded-2xl bg-orange-50"><FileUp className="size-8 text-[#E8590C]" /></span>
                    <span>
                      <span className="block text-lg font-bold">Escolha o arquivo do cardápio</span>
                      <span className="text-sm text-suave">ou arraste e solte aqui</span>
                    </span>
                    <span className="flex flex-wrap justify-center gap-1.5">
                      {["Excel", "CSV", "PDF", "Word", "Texto"].map((t) => <span key={t} className="rounded-full bg-fundo px-2.5 py-1 text-xs font-semibold text-suave">{t}</span>)}
                    </span>
                  </>
                )}
              </button>
              <input
                ref={input} type="file" className="sr-only"
                accept=".xlsx,.xlsm,.xls,.xlsb,.ods,.csv,.tsv,.pdf,.docx,.txt,.md,.json"
                onChange={(e) => { arquivo(e.target.files?.[0]); e.target.value = ""; }}
              />
            </>
          )}

          {fonte === "colar" && (
            <div className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
              <p className="text-sm text-suave">Cole o cardápio do WhatsApp, do Instagram, do site antigo ou células copiadas do Excel. Um prato por linha, com o preço.</p>
              <textarea
                className={`${estiloInput} min-h-64 font-mono text-sm`}
                value={colado}
                onChange={(e) => setColado(e.target.value)}
                placeholder={"LANCHES\nX-Salada ........ R$ 22,90\nPão, hambúrguer, queijo e salada\nX-Bacon .......... R$ 26,90\n\nBEBIDAS\nCoca lata 6,00"}
              />
              <button disabled={!colado.trim()} onClick={() => rodar(async () => lerTextoColado(colado))} className="rounded-2xl bg-tinta px-5 py-3 font-bold text-white disabled:opacity-40">
                Ler texto
              </button>
            </div>
          )}

          {erro && <p role="alert" className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {erro}</p>}

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { i: FileSpreadsheet, t: "Planilha", d: "Acha as colunas sozinho, mesmo sem cabeçalho. Cada aba pode ser uma categoria e colunas P/M/G viram tamanhos." },
              { i: FileText, t: "PDF", d: "Lê o texto do PDF do cardápio. PDF escaneado (foto do papel) não dá para ler." },
              { i: ClipboardPaste, t: "Word ou texto", d: "O arquivo do Word ou o cardápio que você já manda no WhatsApp." },
            ].map(({ i: I, t, d }) => (
              <div key={t} className="rounded-2xl bg-white p-4 shadow-sm">
                <I className="size-5 text-[#E8590C]" />
                <p className="mt-2 font-bold">{t}</p>
                <p className="text-sm text-suave">{d}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-3xl bg-tinta p-5 text-white shadow-sm">
            <FileSpreadsheet className="size-6 text-[#ffb37a]" />
            <p className="mt-2 text-lg font-bold">Comece pela planilha modelo</p>
            <p className="mt-1 text-sm text-white/70">O jeito mais rápido e sem erro: já vem com as colunas certas.</p>
            <ol className="mt-3 space-y-1.5 text-sm text-white/85">
              <li>1. Baixe e abra no Excel ou no Google Planilhas</li>
              <li>2. Preencha categoria, nome, descrição e preço</li>
              <li>3. Salve e envie aqui</li>
            </ol>
            <button onClick={() => baixarModelo()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-tinta">
              <Download className="size-4" /> Baixar planilha modelo
            </button>
          </div>

          <div className="rounded-3xl border border-linha bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 font-bold"><Store className="size-5 text-[#ea1d2c]" /> Tem cardápio no iFood?</p>
            <p className="mt-1.5 text-sm text-suave">
              O iFood não deixa outros sites copiarem o cardápio. Passe os pratos para a <b className="text-tinta">planilha modelo</b> (ou exporte do seu sistema de pedidos) e envie aqui.
            </p>
            <p className="mt-2 text-sm text-suave">
              Dica para as fotos: salve cada foto com o nome do prato (ex.: <code className="text-xs">bacon-duplo.jpg</code>). Na revisão, use <b className="text-tinta">Adicionar várias fotos</b> e cada uma vai sozinha para o prato certo.
            </p>
          </div>

          <button onClick={baixarBackup} className="flex w-full items-center justify-center gap-2 rounded-full border border-linha bg-white px-4 py-2.5 text-sm font-semibold">
            <Download className="size-4" /> Baixar backup do meu cardápio
          </button>
        </aside>
      </div>
      {dialogo}
    </div>
  );
}

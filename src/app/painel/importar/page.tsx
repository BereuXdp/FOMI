"use client";

import { AlertTriangle, ClipboardPaste, Download, FileSpreadsheet, FileText, FileUp, ImagePlus, Images, Link2, Loader2, Store, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { estiloInput, useDialogo } from "@/components/ui";
import { brl } from "@/lib/formato";
import { enviarImagem } from "@/lib/imagem";
import { type LinhaImportada, casarFoto, paraProdutos } from "@/lib/importar";
import { baixarModelo, lerArquivo, lerGoogleSheets, lerIfood, lerTextoColado } from "@/lib/leitores";
import { useLoja } from "@/lib/store";

type Fonte = "arquivo" | "ifood" | "sheets" | "colar";

export default function Importar() {
  const router = useRouter();
  const { importar, produtos, categorias } = useLoja();
  const [fonte, setFonte] = useState<Fonte>("arquivo");
  const [linhas, setLinhas] = useState<LinhaImportada[] | null>(null);
  const [bruto, setBruto] = useState("");
  const [status, setStatus] = useState<{ t: string; pct?: number } | null>(null);
  const [erro, setErro] = useState("");
  const [link, setLink] = useState("");
  const [linkIfood, setLinkIfood] = useState("");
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
    <button onClick={() => { setFonte(v); setErro(""); }} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${fonte === v ? "bg-tinta text-white" : "bg-white"}`}>
      <Icone className="size-4" /> {t}
    </button>
  );

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="lg:col-span-2">
        <h1 className="font-display text-3xl font-extrabold">Importar cardápio</h1>
        <p className="text-suave">Traga o cardápio que você já tem. Você revisa tudo antes de publicar.</p>
      </div>

      <div className="min-w-0 space-y-6">

      <div className="flex flex-wrap gap-2">
        <Aba v="arquivo" icone={FileUp} t="Arquivo" />
        <Aba v="ifood" icone={Store} t="Do iFood" />
        <Aba v="sheets" icone={Link2} t="Google Sheets" />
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
            className={`grid w-full place-items-center gap-3 rounded-3xl border-2 border-dashed p-10 text-center transition ${arrastando ? "border-[#E8590C] bg-orange-50" : "border-linha bg-white hover:border-tinta/30"}`}
          >
            {status ? (
              <>
                <Loader2 className="size-9 animate-spin text-[#E8590C]" />
                <p className="font-semibold">{status.t}</p>
                {status.pct !== undefined && (
                  <span className="h-2 w-64 overflow-hidden rounded-full bg-linha"><span className="block h-full bg-[#E8590C] transition-all" style={{ width: `${Math.round(status.pct * 100)}%` }} /></span>
                )}
              </>
            ) : (
              <>
                <FileUp className="size-9 text-suave" />
                <p className="text-lg font-bold">Arraste o arquivo aqui ou clique para escolher</p>
                <p className="text-sm text-suave">Excel, CSV, ODS, PDF, Word, texto ou backup</p>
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

      {fonte === "ifood" && (
        <form className="space-y-3 rounded-3xl bg-white p-5 shadow-sm" onSubmit={(e) => { e.preventDefault(); rodar(() => lerIfood(linkIfood.trim())); }}>
          <p className="text-sm text-suave">
            Abra a sua loja no site do iFood, copie o endereço da página e cole aqui. Trazemos categorias, pratos, preços, descrições, fotos e complementos,
            e você revisa tudo antes de importar.
          </p>
          <input className={estiloInput} value={linkIfood} onChange={(e) => setLinkIfood(e.target.value)} placeholder="https://www.ifood.com.br/delivery/cidade-uf/sua-loja/1a2b3c4d-..." />
          <button disabled={!linkIfood.trim() || !!status} className="rounded-2xl bg-tinta px-5 py-3 font-bold text-white disabled:opacity-40">
            {status ? "Lendo…" : "Copiar cardápio do iFood"}
          </button>
        </form>
      )}

      {fonte === "sheets" && (
        <form className="space-y-3 rounded-3xl bg-white p-5 shadow-sm" onSubmit={(e) => { e.preventDefault(); rodar(() => lerGoogleSheets(link.trim())); }}>
          <p className="text-sm text-suave">No Google Sheets, clique em <b>Compartilhar</b> → <b>Qualquer pessoa com o link</b> e cole o link aqui.</p>
          <input className={estiloInput} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/..." />
          <button disabled={!link.trim() || !!status} className="rounded-2xl bg-tinta px-5 py-3 font-bold text-white disabled:opacity-40">
            {status ? "Lendo…" : "Ler planilha"}
          </button>
        </form>
      )}

      {fonte === "colar" && (
        <div className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
          <p className="text-sm text-suave">Cole o cardápio do WhatsApp, do Instagram, do site antigo, ou células copiadas do Excel.</p>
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

      {erro && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{erro}</p>}
      </div>

      <aside className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {[
              { i: FileSpreadsheet, t: "Planilha", d: "Reconhece as colunas sozinho, mesmo sem cabeçalho. Cada aba pode ser uma categoria. Colunas de tamanho (P/M/G) viram opções." },
              { i: FileText, t: "PDF", d: "Lê o texto do PDF do cardápio. PDF escaneado (foto) não é aceito." },
              { i: ClipboardPaste, t: "Word ou texto", d: "Mande o arquivo do Word ou cole o cardápio que você já usa no WhatsApp ou no Instagram." },
            ].map(({ i: I, t, d }) => (
              <div key={t} className="rounded-2xl bg-white p-4 shadow-sm">
                <I className="size-5 text-[#E8590C]" />
                <p className="mt-2 font-bold">{t}</p>
                <p className="text-sm text-suave">{d}</p>
              </div>
            ))}
          </div>
        <div className="grid gap-2 text-sm">
          <button onClick={() => baixarModelo()} className="flex items-center justify-center gap-2 rounded-full border border-linha bg-white px-4 py-2.5 font-semibold"><Download className="size-4" /> Baixar planilha modelo</button>
          <button onClick={baixarBackup} className="flex items-center justify-center gap-2 rounded-full border border-linha bg-white px-4 py-2.5 font-semibold"><Download className="size-4" /> Baixar backup do meu cardápio</button>
        </div>
      </aside>
      {dialogo}
    </div>
  );
}


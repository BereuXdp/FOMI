"use client";

import { AlertTriangle, ClipboardPaste, Download, FileSpreadsheet, FileText, FileUp, ImagePlus, Images, Loader2, Search, Store, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { estiloInput, useDialogo } from "@/components/ui";
import { acharPratoIgual, brl } from "@/lib/formato";
import { enviarImagem } from "@/lib/imagem";
import { type LinhaImportada, casarFoto, fotoDoIfood, paraProdutos } from "@/lib/importar";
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
  const [modo, setModo] = useState<"somar" | "substituir" | "atualizar">("somar");
  // /painel/importar?modo=atualizar (botão "Atualizar cardápio" da aba Cardápio)
  useEffect(() => {
    if (new URLSearchParams(location.search).get("modo") === "atualizar") setModo("atualizar");
  }, []);
  const [arrastando, setArrastando] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { confirmar: confirmarDialogo, dialogo } = useDialogo();
  const [enviando, setEnviando] = useState<Record<string, boolean>>({});
  const [avisoFotos, setAvisoFotos] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "sem-preco" | "sem-foto">("todos");
  const [busca, setBusca] = useState("");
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
      // fotos do iFood: a linha começa sem foto e a foto entra quando o Fomi terminar de guardar
      const doIfood = r.linhas.filter((l) => fotoDoIfood(l.foto)).map((l) => [l.id, l.foto!] as const);
      if (/\.(m?html?|mht)$/i.test(f.name)) setTimeout(() => fotosDoIfood(doIfood, r.linhas.length));
      return r.linhas.map((l) => (fotoDoIfood(l.foto) ? { ...l, foto: undefined } : l));
    });

  /** O navegador do dono baixa a foto pública do prato no iFood e guarda no Fomi. Se não der, o prato fica sem foto. */
  const fotosDoIfood = async (lista: (readonly [string, string])[], total: number) => {
    setEnviando(Object.fromEntries(lista.map(([id]) => [id, true])));
    let falhou = 0;
    for (let i = 0; i < lista.length; i += 3) {
      await Promise.all(lista.slice(i, i + 3).map(async ([id, url]) => {
        try {
          const r = await fetch(url);
          if (!r.ok) throw new Error();
          const b = await r.blob();
          await fotoDe(id, new File([b], "foto.jpg", { type: b.type || "image/jpeg" }));
        } catch {
          falhou++;
          setEnviando((e) => ({ ...e, [id]: false }));
        }
      }));
    }
    const sem = total - lista.length + falhou;
    setAvisoFotos(`${lista.length - falhou} foto${lista.length - falhou === 1 ? "" : "s"} trazida${lista.length - falhou === 1 ? "" : "s"} do iFood.${sem ? ` ${sem} prato${sem === 1 ? "" : "s"} sem foto: se tiver${sem === 1 ? "" : "em"} foto no iFood, abra a loja, role devagar até o fim (o iFood só carrega a foto quando ela aparece na tela), salve de novo e envie. Ou coloque pelo botão da linha.` : ""}`);
  };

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
  const comFoto = incluidas.filter((l) => l.foto).length;
  const catDe = (l: LinhaImportada) => l.categoria.trim() || "Cardápio";

  // no modo atualizar: quantos pratos são novos, quantos mudam de preço e quantos ficam iguais
  const resumoAtualizar = useMemo(() => {
    if (modo !== "atualizar" || !linhas) return null;
    const { produtos: p } = paraProdutos(linhas);
    let novos = 0, mudam = 0, iguais = 0;
    for (const x of p) {
      const i = acharPratoIgual(produtos, x);
      if (i < 0) novos++;
      else if (x.preco && x.preco !== produtos[i].preco) mudam++;
      else iguais++;
    }
    return { novos, mudam, iguais };
  }, [modo, linhas, produtos]);

  const confirmar = async () => {
    if (modo === "substituir" && produtos.length &&
      !(await confirmarDialogo("Substituir o cardápio?", `Os ${produtos.length} pratos e as categorias de agora saem, e entram os ${incluidas.length} importados.`, "Substituir"))) return;
    const { categorias: c, produtos: p } = paraProdutos(linhas!);
    importar(c, p, modo);
    router.push("/painel/cardapio");
  };
  const recomecar = async () => {
    if (await confirmarDialogo("Começar de novo?", "O que você corrigiu aqui e as fotos colocadas nesta revisão se perdem.", "Começar de novo")) {
      setLinhas(null); setBruto(""); setAvisoFotos(""); setFiltro("todos"); setBusca("");
    }
  };

  const baixarBackup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ categorias, produtos }, null, 2)], { type: "application/json" }));
    a.download = "backup-cardapio.json";
    a.click();
  };

  // ------------------------------------------------------------------ revisão
  if (linhas?.length) {
    const termo = busca.trim().toLowerCase();
    const aparece = (l: LinhaImportada) =>
      (filtro === "todos" || (filtro === "sem-preco" ? l.incluir && !l.preco : l.incluir && !l.foto)) &&
      (!termo || `${l.nome} ${l.descricao} ${l.categoria}`.toLowerCase().includes(termo));
    const nomesCats = [...new Set(linhas.map(catDe))];
    const grupos = nomesCats.map((nome) => ({ nome, todas: linhas.filter((l) => catDe(l) === nome) })).map((g) => ({ ...g, vistas: g.todas.filter(aparece) }));
    const renomear = (de: string, para: string) => setLinhas((ls) => ls!.map((l) => (catDe(l) === de ? { ...l, categoria: para } : l)));
    const marcarGrupo = (nome: string, sim: boolean) => setLinhas((ls) => ls!.map((l) => (catDe(l) === nome ? { ...l, incluir: sim } : l)));
    const Filtro = ({ v, t, n, alerta = false }: { v: typeof filtro; t: string; n: number; alerta?: boolean }) => (
      <button
        onClick={() => setFiltro(v)}
        aria-pressed={filtro === v}
        className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${filtro === v ? "border-tinta bg-tinta text-white" : alerta && n ? "border-amber-300 bg-amber-50 text-amber-900" : "border-linha bg-white"}`}
      >
        {t} <span className={`rounded-full px-1.5 text-xs ${filtro === v ? "bg-white/20" : "bg-fundo"}`}>{n}</span>
      </button>
    );

    return (
      <div className="mx-auto max-w-5xl space-y-5 pb-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--destaque)]">Passo 2 de 3</p>
            <h1 className="font-display text-3xl font-extrabold">Revise antes de importar</h1>
            <p className="text-suave">Toque em qualquer campo para corrigir. Desmarque o que não quer trazer.</p>
          </div>
          <button onClick={recomecar} className="rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold">Começar de novo</button>
        </div>

        {/* resumo e fotos */}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="grid grid-cols-3 gap-3">
            {[
              [incluidas.length, `prato${incluidas.length === 1 ? "" : "s"}`, ""],
              [new Set(incluidas.map(catDe)).size, "categorias", ""],
              [comFoto, "com foto", incluidas.length ? `${Math.round((comFoto / incluidas.length) * 100)}%` : ""],
            ].map(([n, t, extra]) => (
              <div key={String(t)} className="rounded-2xl bg-white p-3 shadow-sm sm:p-4">
                <p className="text-2xl font-extrabold tabular-nums">{n}</p>
                <p className="text-sm text-suave">{t}{extra && <span className="ml-1 font-semibold text-tinta">{extra}</span>}</p>
              </div>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-tinta px-5 py-3 text-white shadow-sm sm:max-w-xs">
            <Images className="size-6 shrink-0" />
            <span>
              <b className="block">Adicionar várias fotos</b>
              <span className="text-xs text-white/70">Arquivo com o nome do prato vai sozinho para ele (bacon-duplo.jpg → Bacon Duplo)</span>
            </span>
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { variasFotos(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
        {avisoFotos && <p role="status" className="rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">{avisoFotos}</p>}

        {/* filtros e busca */}
        <div className="flex flex-wrap items-center gap-2">
          <Filtro v="todos" t="Todos" n={linhas.length} />
          <Filtro v="sem-preco" t="Sem preço" n={semPreco} alerta />
          <Filtro v="sem-foto" t="Sem foto" n={incluidas.length - comFoto} />
          <label className="relative ml-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-suave" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar prato" aria-label="Procurar prato" className="w-full rounded-full border border-linha bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-tinta" />
          </label>
        </div>
        {semPreco > 0 && filtro !== "sem-preco" && (
          <p className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle className="size-4 shrink-0" /> {semPreco} prato{semPreco === 1 ? "" : "s"} sem preço: entra{semPreco === 1 ? "" : "m"} como “Esgotado” até você colocar o preço.
            <button onClick={() => setFiltro("sem-preco")} className="ml-auto font-bold underline">Ver só esses</button>
          </p>
        )}

        <datalist id="cats-importar">{nomesCats.map((c) => <option key={c} value={c} />)}</datalist>

        {/* pratos por categoria */}
        {grupos.map((g, gi) => !g.vistas.length ? null : (
          <section key={gi} className="overflow-hidden rounded-3xl bg-white shadow-sm">
            <header className="flex items-center gap-3 border-b border-linha bg-fundo/60 px-4 py-3">
              <input
                type="checkbox"
                checked={g.todas.every((l) => l.incluir)}
                ref={(el) => { if (el) el.indeterminate = g.todas.some((l) => l.incluir) && !g.todas.every((l) => l.incluir); }}
                onChange={(e) => marcarGrupo(g.nome, e.target.checked)}
                aria-label={`Marcar todos de ${g.nome}`}
              />
              <input
                value={g.nome}
                onChange={(e) => renomear(g.nome, e.target.value)}
                aria-label="Nome da categoria"
                className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1 text-lg font-extrabold hover:bg-white focus:bg-white focus:outline-none"
              />
              <span className="shrink-0 text-sm text-suave">{g.todas.filter((l) => l.incluir).length} de {g.todas.length}</span>
            </header>
            <ul className="divide-y divide-linha">
              {g.vistas.map((l) => (
                <li key={l.id} className={`grid grid-cols-[auto_56px_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 [grid-template-areas:'c_f_n_l'_'c_f_p_l'] sm:grid-cols-[auto_56px_minmax(0,1fr)_128px_auto] sm:[grid-template-areas:'c_f_n_p_l'] ${l.incluir ? "" : "opacity-45"}`}>
                  <input type="checkbox" className="mt-4 [grid-area:c]" checked={l.incluir} onChange={() => m(l.id, { incluir: !l.incluir })} aria-label={`Incluir ${l.nome}`} />
                  <div className="relative size-14 [grid-area:f]">
                    <label className={`grid size-14 cursor-pointer place-items-center overflow-hidden rounded-xl border-2 ${l.foto ? "border-transparent" : "border-dashed border-linha"} hover:border-tinta`} title="Escolher foto">
                      {enviando[l.id] ? <Loader2 className="size-4 animate-spin text-suave" /> : l.foto ? <img src={l.foto} alt="" className="size-full object-cover" /> : <ImagePlus className="size-5 text-suave" />}
                      <input type="file" accept="image/*" className="sr-only" aria-label={`Foto de ${l.nome}`} onChange={(e) => { fotoDe(l.id, e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                    {l.foto && !enviando[l.id] && (
                      <button onClick={() => m(l.id, { foto: undefined })} aria-label={`Tirar a foto de ${l.nome}`} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-tinta text-white"><X className="size-3" /></button>
                    )}
                  </div>
                  <div className="min-w-0 [grid-area:n]">
                    <input className="w-full rounded-lg px-2 py-1 font-bold hover:bg-fundo focus:bg-fundo focus:outline-none" value={l.nome} aria-label="Nome do prato" onChange={(e) => m(l.id, { nome: e.target.value })} />
                    <input className="w-full rounded-lg px-2 py-1 text-sm text-suave hover:bg-fundo focus:bg-fundo focus:outline-none" value={l.descricao} placeholder="Descrição (opcional)" aria-label={`Descrição de ${l.nome}`} onChange={(e) => m(l.id, { descricao: e.target.value })} />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 pt-1 text-xs text-suave">
                      <label className="flex items-center gap-1">Categoria
                        <input list="cats-importar" className="w-32 rounded-md border border-linha bg-white px-1.5 py-0.5 text-tinta focus:border-tinta focus:outline-none" value={l.categoria} aria-label={`Categoria de ${l.nome}`} onChange={(e) => m(l.id, { categoria: e.target.value })} />
                      </label>
                      <label className="flex items-center gap-1">Código
                        <input className="w-16 rounded-md border border-linha bg-white px-1.5 py-0.5 font-mono text-tinta focus:border-tinta focus:outline-none" value={l.codigo} placeholder="—" aria-label={`Código de ${l.nome}`} onChange={(e) => m(l.id, { codigo: e.target.value })} />
                      </label>
                      {l.precosExtras.length > 0 && <span>+ tamanhos: {l.precosExtras.map(brl).join(" · ")}</span>}
                      {!!l.complementos?.length && <span title={l.complementos.map((g) => g.nome).join(", ")}>+ {l.complementos.length} grupo(s) de complementos</span>}
                    </div>
                  </div>
                  <label className="flex items-center gap-1 rounded-lg px-2 [grid-area:p] sm:mt-1">
                    <span className="text-sm text-suave">R$</span>
                    <input
                      className={`w-24 rounded-lg px-2 py-1.5 text-right font-semibold tabular-nums hover:bg-fundo focus:bg-fundo focus:outline-none ${l.preco ? "" : "bg-amber-50 ring-1 ring-amber-300"}`}
                      defaultValue={l.preco ? l.preco.toFixed(2).replace(".", ",") : ""}
                      placeholder="0,00"
                      inputMode="decimal"
                      aria-label={`Preço de ${l.nome}`}
                      onChange={(e) => m(l.id, { preco: Number(e.target.value.replace(",", ".")) || 0 })}
                    />
                  </label>
                  <button onClick={() => setLinhas(linhas.filter((x) => x.id !== l.id))} aria-label={`Tirar ${l.nome} da lista`} className="mt-2 grid size-9 place-items-center rounded-full text-suave [grid-area:l] hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {grupos.every((g) => !g.vistas.length) && (
          <p className="rounded-3xl bg-white p-8 text-center text-suave shadow-sm">
            Nenhum prato aqui. <button onClick={() => { setFiltro("todos"); setBusca(""); }} className="font-bold text-tinta underline">Mostrar todos</button>
          </p>
        )}

        {bruto && (
          <details className="rounded-2xl bg-white p-4 text-sm shadow-sm">
            <summary className="cursor-pointer font-semibold">Ver o texto que foi lido do arquivo</summary>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-xs text-suave">{bruto}</pre>
          </details>
        )}

        <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-3xl bg-tinta p-3 text-white shadow-xl sm:p-4">
          <div className="flex gap-1 rounded-full bg-white/10 p-1 text-sm">
            {([["atualizar", "Atualizar"], ["somar", "Somar tudo"], ["substituir", "Substituir tudo"]] as const).map(([v, t]) => (
              <button key={v} onClick={() => setModo(v)} aria-pressed={modo === v} className={`rounded-full px-3 py-1.5 font-semibold ${modo === v ? "bg-white text-tinta" : ""}`}>{t}</button>
            ))}
          </div>
          <span className="text-xs text-white/70">
            {modo === "atualizar" && resumoAtualizar
              ? `${resumoAtualizar.novos} novo${resumoAtualizar.novos === 1 ? "" : "s"} · ${resumoAtualizar.mudam} com preço novo · ${resumoAtualizar.iguais} igua${resumoAtualizar.iguais === 1 ? "l" : "is"}`
              : modo === "somar" ? `Os ${produtos.length} pratos de agora continuam e todos entram.` : `Os ${produtos.length} pratos de agora saem.`}
          </span>
          {subindo > 0 && <span className="ml-auto flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" /> Enviando {subindo} foto{subindo === 1 ? "" : "s"}…</span>}
          <button onClick={confirmar} disabled={!incluidas.length || subindo > 0} className={`${subindo ? "" : "ml-auto"} rounded-2xl bg-[var(--destaque)] px-6 py-3 font-bold disabled:opacity-40`}>
            {modo === "atualizar" ? "Atualizar cardápio" : <>Importar {incluidas.length} prato{incluidas.length === 1 ? "" : "s"}{comFoto ? ` (${comFoto} com foto)` : ""}</>}
          </button>
        </div>
        {dialogo}
      </div>
    );
  }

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
            <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${n === 0 ? "bg-[var(--destaque)] text-white" : "bg-fundo text-suave"}`}>{n + 1}</span>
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
                className={`grid min-h-72 w-full place-items-center gap-3 rounded-3xl border-2 border-dashed p-10 text-center transition ${arrastando ? "border-[var(--destaque)] bg-red-50" : "border-linha bg-white hover:border-tinta/30"}`}
              >
                {status ? (
                  <>
                    <Loader2 className="size-10 animate-spin text-[var(--destaque)]" />
                    <p className="font-semibold">{status.t}</p>
                    {status.pct !== undefined && (
                      <span className="h-2 w-64 overflow-hidden rounded-full bg-linha"><span className="block h-full bg-[var(--destaque)] transition-all" style={{ width: `${Math.round(status.pct * 100)}%` }} /></span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="grid size-16 place-items-center rounded-2xl bg-red-50"><FileUp className="size-8 text-[var(--destaque)]" /></span>
                    <span>
                      <span className="block text-lg font-bold">Escolha o arquivo do cardápio</span>
                      <span className="text-sm text-suave">ou arraste e solte aqui</span>
                    </span>
                    <span className="flex flex-wrap justify-center gap-1.5">
                      {["Excel", "CSV", "PDF", "Word", "Texto", "Página do iFood"].map((t) => <span key={t} className="rounded-full bg-fundo px-2.5 py-1 text-xs font-semibold text-suave">{t}</span>)}
                    </span>
                  </>
                )}
              </button>
              <input
                ref={input} type="file" className="sr-only"
                accept=".xlsx,.xlsm,.xls,.xlsb,.ods,.csv,.tsv,.pdf,.docx,.txt,.md,.json,.html,.htm,.mhtml,.mht"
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
                <I className="size-5 text-[var(--destaque)]" />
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
            <p className="flex items-center gap-2 font-bold"><Store className="size-5 text-[#ea1d2c]" /> Importar do iFood</p>
            <p className="mt-1.5 text-sm text-suave">Traz categorias, pratos, descrições, preços e fotos da sua loja no iFood. Faça no computador:</p>
            <ol className="mt-2 space-y-1.5 text-sm text-suave">
              <li>1. Abra a página da sua loja no iFood e <b className="text-tinta">role devagar até o fim</b>, esperando as fotos aparecerem (o iFood só carrega a foto quando ela aparece na tela)</li>
              <li>2. Aperte <b className="text-tinta">Ctrl+S</b> (no Mac, <b className="text-tinta">Cmd+S</b>) e, em Tipo, escolha <b className="text-tinta">Página da Web, arquivo único</b></li>
              <li>3. Envie aqui o arquivo que termina em <code className="text-xs">.mhtml</code></li>
            </ol>
            <button onClick={() => { setFonte("arquivo"); setTimeout(() => input.current?.click()); }} disabled={!!status} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ea1d2c] px-4 py-3 text-sm font-bold text-white disabled:opacity-40">
              <FileUp className="size-4" /> Enviar página do iFood
            </button>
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

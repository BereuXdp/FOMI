"use client";

import { ArrowDown, ArrowUp, Check, Clock, Layers, ListOrdered, MessageSquareText, FileDown, FileUp, GripVertical, ImagePlus, Loader2, Pencil, Plus, Trash2, X, Zap } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Foto } from "@/components/Foto";
import { Campo, Folha, estiloInput, useDialogo } from "@/components/ui";
import { LinkCompacto } from "@/components/LinkCardapio";
import { PrimeirosPassos } from "@/components/PrimeirosPassos";
import { ICONES, Icone, etiquetasDa, type NomeIcone } from "@/lib/etiquetas";
import { brl, naCategoria, novoId } from "@/lib/formato";
import { PreviaCelular } from "@/components/PreviaCelular";
import { TrocarCardapio } from "@/components/Cardapios";
import { useEnvioImagem } from "@/lib/imagem";
import { emitir } from "@/lib/integracoes";
import { useLoja } from "@/lib/store";
import { DIAS_CURTOS, agoraLocal, categoriaVisivel, resumoQuando } from "@/lib/horario";
import type { Categoria, GrupoComplemento, Produto, Quando } from "@/lib/tipos";

const TIPO_CATEGORIA = "application/x-fomi-categoria";
/** O mouse está na metade de baixo do elemento? (a categoria cai depois dele) */
const metadeDeBaixo = (e: React.DragEvent) => { const r = e.currentTarget.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; };

export default function GerenciarCardapio() {
  const { loja, categorias, produtos, salvarProduto, removerProduto, salvarCategoria, removerCategoria, moverProduto, moverCategoria, moverCategoriaPara, restaurarDemo, importar } = useLoja();
  // o que foi apagado no "Apagar todos os pratos", para o Desfazer
  const [apagado, setApagado] = useState<{ categorias: Categoria[]; produtos: Produto[] } | null>(null);
  const apagarTudo = async () => {
    if (!(await confirmar(`Apagar todos os ${produtos.length} pratos?`, `Os pratos e as ${categorias.length} categorias saem do cardápio. Fotos, preços e complementos vão junto.`, "Apagar tudo"))) return;
    setApagado({ categorias, produtos });
    importar([], [], "substituir");
  };
  // a prévia ao lado mostra o cardápio como está agora (tudo aqui já salva sozinho)
  const dadosPrevia = useMemo(() => ({ loja, categorias, produtos }), [loja, categorias, produtos]);
  // categoria sendo arrastada e onde ela vai cair (antes ou depois de qual)
  const [arrastandoCat, setArrastandoCat] = useState<string | null>(null);
  const [alvoCat, setAlvoCat] = useState<{ id: string; depois: boolean } | null>(null);
  const [organizar, setOrganizar] = useState(false);
  const [editando, setEditando] = useState<Produto | null>(null);
  const { perguntar, confirmar, dialogo } = useDialogo();
  // prato sendo arrastado e a categoria em que ele está passando por cima
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [horarioDe, setHorarioDe] = useState<Categoria | null>(null);
  const soltar = (e: React.DragEvent, categoriaId: string, antesDe?: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || arrastando;
    if (id && produtos.some((p) => p.id === id)) moverProduto(id, categoriaId, antesDe);
    setArrastando(null);
    setSobre(null);
  };

  const novoProduto = (categoriaId: string): Produto => ({
    id: novoId(), categoriaId, nome: "", descricao: "", preco: 0, emoji: "🍽️", serve: 1, tags: [], disponivel: true, complementos: [],
  });
  // salvar vazio tira o aviso; cancelar não muda nada
  const editarAviso = async (c: Categoria) => {
    const t = await perguntar(`Aviso de “${c.nome}” para o cliente`, c.aviso ?? "", "Salvar", true);
    if (t !== null) salvarCategoria({ ...c, aviso: t || undefined });
  };
  const novaCategoria = async () => { const nome = await perguntar("Nova categoria", "", "Criar"); if (nome?.trim()) salvarCategoria({ id: novoId(), nome: nome.trim() }); };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Cardápio</h1>
          <TrocarCardapio className="my-3" />
          <p className="text-suave">{produtos.length} produtos em {categorias.length} categorias.{produtos.length > 1 && " Arraste os pratos ou as categorias inteiras para mudar a ordem."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {categorias.length > 1 && (
            <button onClick={() => setOrganizar((o) => !o)} aria-pressed={organizar} className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold ${organizar ? "border-tinta bg-tinta text-white" : "border-linha bg-white"}`}>
              <ListOrdered className="size-4" /> {organizar ? "Pronto" : "Organizar categorias"}
            </button>
          )}
          {produtos.length > 0 ? (
            <Link href="/painel/importar?modo=atualizar" className="flex items-center gap-1.5 rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold"><FileUp className="size-4" /> Atualizar cardápio</Link>
          ) : (
            <Link href="/painel/importar" className="rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold">Importar cardápio</Link>
          )}
          {produtos.length > 0 && <Link href="/painel/cardapio/pdf" className="flex items-center gap-1.5 rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold"><FileDown className="size-4" /> Exportar PDF</Link>}
          <button onClick={novaCategoria} className="flex items-center gap-1.5 rounded-full bg-tinta px-4 py-2 text-sm font-bold text-white">
            <Plus className="size-4" /> Categoria
          </button>
        </div>
      </div>

      <PrimeirosPassos />
      <LinkCompacto />

      {!categorias.length && (
        <section className="rounded-3xl border-2 border-dashed border-linha bg-white p-8 text-center">
          <p className="text-4xl">🍽️</p>
          <p className="mt-2 text-xl font-extrabold">Seu cardápio está vazio</p>
          <p className="mx-auto mt-1 max-w-md text-suave">Traga o cardápio que você já tem (PDF, planilha, Word ou texto) ou comece criando uma categoria, como &quot;Lanches&quot; ou &quot;Promoção relâmpago&quot;.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/painel/importar" className="flex items-center gap-2 rounded-2xl bg-tinta px-5 py-3 font-bold text-white"><FileUp className="size-4" /> Importar meu cardápio</Link>
            <button onClick={novaCategoria} className="flex items-center gap-2 rounded-2xl border border-linha px-5 py-3 font-semibold"><Plus className="size-4" /> Criar categoria</button>
          </div>
          <button onClick={() => restaurarDemo()} className="mt-4 text-sm text-suave underline">ou ver como fica com um cardápio de exemplo</button>
        </section>
      )}

      {organizar && <p className="rounded-2xl bg-white px-4 py-3 text-sm text-suave shadow-sm">Arraste as categorias para cima ou para baixo. A prévia ao lado muda na hora.</p>}
      {categorias.map((c, ci) => {
        const lista = produtos.filter((p) => naCategoria(p, c.id));
        return (
          <section
            key={c.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData(TIPO_CATEGORIA, c.id);
              requestAnimationFrame(() => setArrastandoCat(c.id));
            }}
            onDragEnd={() => requestAnimationFrame(() => { setArrastandoCat(null); setAlvoCat(null); })}
            onDragOver={(e) => {
              e.preventDefault();
              if (e.dataTransfer.types.includes(TIPO_CATEGORIA)) {
                const depois = metadeDeBaixo(e);
                if (alvoCat?.id !== c.id || alvoCat.depois !== depois) setAlvoCat({ id: c.id, depois });
              } else if (sobre !== c.id) setSobre(c.id);
            }}
            onDrop={(e) => {
              const cat = e.dataTransfer.getData(TIPO_CATEGORIA);
              if (!cat) return soltar(e, c.id);
              e.preventDefault();
              moverCategoriaPara(cat, metadeDeBaixo(e) ? categorias[ci + 1]?.id : c.id);
              setArrastandoCat(null);
              setAlvoCat(null);
            }}
            className={`relative rounded-3xl bg-white p-4 shadow-sm transition sm:p-5 ${sobre === c.id ? "ring-2 ring-[var(--destaque)]" : ""} ${arrastandoCat === c.id ? "opacity-40" : ""}`}
          >
            {alvoCat?.id === c.id && arrastandoCat !== c.id && <div className={`absolute inset-x-6 h-1 rounded-full bg-[var(--destaque)] ${alvoCat.depois ? "-bottom-3.5" : "-top-3.5"}`} />}
            <div className={`flex items-center gap-1 ${organizar ? "" : "mb-2"}`}>
              <GripVertical className="size-5 shrink-0 cursor-grab text-suave" aria-label="Arraste para mudar a ordem da categoria" />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold">{c.nome} <span className="text-sm font-normal text-suave">· {lista.length}</span></h2>
                {c.aviso && <button onClick={() => editarAviso(c)} className="block text-left text-sm text-suave">{c.aviso}</button>}
                {c.quando && (
                  <button onClick={() => setHorarioDe(c)} className={`mt-0.5 flex items-center gap-1.5 text-left text-xs font-semibold ${categoriaVisivel(c) ? "text-green-700" : "text-suave"}`}>
                    <Clock className="size-3.5 shrink-0" /> {categoriaVisivel(c) ? "No cardápio agora" : "Escondida agora"} · {resumoQuando(c)}
                  </button>
                )}
              </div>
              <button onClick={() => editarAviso(c)} aria-label={`Aviso de ${c.nome}`} title="Aviso para o cliente" className={`grid size-8 place-items-center rounded-full hover:bg-fundo ${c.aviso ? "text-[var(--destaque)]" : ""}`}><MessageSquareText className="size-4" /></button>
              <button onClick={() => setHorarioDe(c)} aria-label={`Horário de ${c.nome}`} className={`grid size-8 place-items-center rounded-full hover:bg-fundo ${c.quando ? "text-[var(--destaque)]" : ""}`}><Clock className="size-4" /></button>
              <button onClick={() => moverCategoria(c.id, -1)} disabled={ci === 0} aria-label={`Subir ${c.nome}`} className="grid size-8 place-items-center rounded-full hover:bg-fundo disabled:opacity-25"><ArrowUp className="size-4" /></button>
              <button onClick={() => moverCategoria(c.id, 1)} disabled={ci === categorias.length - 1} aria-label={`Descer ${c.nome}`} className="grid size-8 place-items-center rounded-full hover:bg-fundo disabled:opacity-25"><ArrowDown className="size-4" /></button>
              <button onClick={async () => { const n = await perguntar("Renomear categoria", c.nome); if (n?.trim()) salvarCategoria({ ...c, nome: n.trim() }); }} aria-label="Renomear categoria" className="grid size-8 place-items-center rounded-full hover:bg-fundo"><Pencil className="size-4" /></button>
              <button onClick={async () => (await confirmar(`Apagar "${c.nome}"?`, lista.length ? `${lista.length === 1 ? "O produto" : `Os ${lista.length} produtos`} dessa categoria também ${lista.length === 1 ? "será apagado" : "serão apagados"}. Para guardar, arraste para outra categoria antes.` : undefined, "Apagar")) && removerCategoria(c.id)} aria-label="Apagar categoria" className="grid size-8 place-items-center rounded-full text-suave hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
            </div>
            {!organizar && <>
            {!lista.length && <p className="rounded-2xl border-2 border-dashed border-linha py-5 text-center text-sm text-suave">Arraste pratos para cá ou adicione um novo.</p>}
            <ul className="divide-y divide-linha">
              {lista.map((p) => { const aqui = p.categoriaId === c.id; return (
                <li
                  key={p.id}
                  draggable={aqui}
                  onDragStart={(e) => {
                    e.stopPropagation();
                    if (!aqui) return e.preventDefault();
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", p.id);
                    // mudar o visual no mesmo instante cancela o arrasto no Chrome: espera o próximo quadro
                    requestAnimationFrame(() => setArrastando(p.id));
                  }}
                  onDragEnd={() => requestAnimationFrame(() => { setArrastando(null); setSobre(null); })}
                  onDrop={(e) => { if (e.dataTransfer.types.includes(TIPO_CATEGORIA)) return; e.stopPropagation(); soltar(e, c.id, p.id); }}
                  className={`flex items-center gap-3 py-3 ${arrastando === p.id ? "opacity-40" : ""}`}
                >
                  {aqui ? <GripVertical className="size-4 shrink-0 cursor-grab text-suave" aria-hidden /> : <Layers className="size-4 shrink-0 text-suave" aria-label="Também aparece aqui" />}
                  <Foto src={p.foto} emoji={p.emoji} className="size-14 shrink-0 rounded-xl" />
                  <button onClick={() => setEditando(p)} className="min-w-0 flex-1 text-left">
                    <p className="truncate font-semibold">{p.codigo && <span className="mr-1.5 rounded-md bg-fundo px-1.5 py-0.5 font-mono text-xs text-suave">{p.codigo}</span>}{p.nome}</p>
                    <p className="text-sm text-suave">{brl(p.preco)}{p.complementos.length ? ` · ${p.complementos.length} grupo(s) de complementos` : ""}</p>
                    {!aqui && <p className="text-xs font-semibold text-[var(--destaque)]">Também aparece aqui · principal em {categorias.find((x) => x.id === p.categoriaId)?.nome}</p>}
                  </button>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-suave">
                    <span className="hidden sm:inline">{p.disponivel ? "Disponível" : "Esgotado"}</span>
                    <input type="checkbox" className="peer sr-only" checked={p.disponivel} onChange={() => salvarProduto({ ...p, disponivel: !p.disponivel })} />
                    <span className="h-6 w-10 rounded-full bg-linha p-0.5 transition peer-checked:bg-green-600 [&>span]:peer-checked:translate-x-4">
                      <span className="block size-5 rounded-full bg-white shadow transition" />
                    </span>
                  </label>
                  <button onClick={() => setEditando(p)} aria-label="Editar" className="grid size-9 place-items-center rounded-full hover:bg-fundo"><Pencil className="size-4" /></button>
                </li>
              ); })}
            </ul>
            <button onClick={() => setEditando(novoProduto(c.id))} className="mt-2 flex items-center gap-1.5 text-sm font-bold text-[var(--destaque)]"><Plus className="size-4" /> Adicionar produto</button>
            </>}
          </section>
        );
      })}

      {apagado && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl bg-tinta px-4 py-3 text-sm text-white">
          <span className="flex-1">Cardápio apagado: {apagado.produtos.length} pratos e {apagado.categorias.length} categorias.</span>
          <button onClick={() => { importar(apagado.categorias, apagado.produtos, "substituir"); setApagado(null); }} className="rounded-full bg-white px-4 py-1.5 font-bold text-tinta">Desfazer</button>
          <button onClick={() => setApagado(null)} aria-label="Fechar aviso" className="grid size-8 place-items-center rounded-full hover:bg-white/10"><X className="size-4" /></button>
        </div>
      )}

      {produtos.length > 0 && (
        <button onClick={apagarTudo} className="flex items-center gap-1.5 text-sm font-semibold text-red-600 hover:underline">
          <Trash2 className="size-4" /> Apagar todos os pratos
        </button>
      )}

      {categorias.length > 0 && (
        <button onClick={async () => (await confirmar("Trocar pelo cardápio de exemplo?", "Isso apaga seu cardápio, a personalização e os pedidos.", "Trocar")) && restaurarDemo()} className="text-sm text-suave underline">
          Trocar pelo cardápio de exemplo
        </button>
      )}

    </div>
      <PreviaCelular dados={dadosPrevia} className="hidden xl:sticky xl:top-8 xl:block xl:h-[calc(100dvh-4rem)]" />
      <Folha aberta={!!horarioDe} fechar={() => setHorarioDe(null)} titulo={horarioDe ? `Quando “${horarioDe.nome}” aparece` : ""}>
        {horarioDe && <HorarioCategoria key={horarioDe.id} c={horarioDe} salvar={(c) => { salvarCategoria(c); setHorarioDe(null); }} />}
      </Folha>
      <Folha aberta={!!editando} fechar={() => setEditando(null)} titulo={editando?.nome || "Novo produto"} largura="max-w-2xl">
        {editando && (
          <Editor
            key={editando.id}
            inicial={editando}
            salvar={(p) => { salvarProduto(p); emitir("cardapio.alterado", { produto: p.nome, preco: p.preco, disponivel: p.disponivel }); setEditando(null); }}
            remover={produtos.some((x) => x.id === editando.id) ? async () => { if (await confirmar("Apagar este produto?", undefined, "Apagar")) { removerProduto(editando.id); setEditando(null); } } : undefined}
          />
        )}
      </Folha>
      {dialogo}
    </div>
  );
}

/** Etiquetas do prato: as padrão e as da loja, com ícone. Dá para criar e apagar as da loja aqui. */
function Etiquetas({ tags, mudar }: { tags: string[]; mudar: (t: string[]) => void }) {
  const loja = useLoja((s) => s.loja);
  const { salvarEtiqueta, removerEtiqueta } = useLoja();
  const { confirmar, dialogo } = useDialogo();
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState("");
  const [icone, setIcone] = useState<NomeIcone>("Tag");
  const todas = etiquetasDa(loja);
  const proprias = new Set((loja.etiquetas ?? []).map((e) => e.id));

  const criar = () => {
    const n = nome.trim();
    if (!n) return;
    const e = { id: `e-${novoId()}`, nome: n.slice(0, 30), icone };
    salvarEtiqueta(e);
    mudar([...tags, e.id]);
    setNome("");
    setIcone("Tag");
    setCriando(false);
  };

  return (
    <div>
      <p className="mb-2 text-sm font-semibold">Etiquetas</p>
      <div className="flex flex-wrap gap-2">
        {todas.map((e) => {
          const on = tags.includes(e.id);
          return (
            <span key={e.id} className={`flex items-center rounded-full border text-sm font-semibold ${on ? "border-tinta bg-tinta text-white" : "border-linha"}`}>
              <button type="button" aria-pressed={on} onClick={() => mudar(on ? tags.filter((x) => x !== e.id) : [...tags, e.id])} className="flex items-center gap-1.5 py-1.5 pl-3 pr-3">
                <Icone nome={e.icone} className="size-4" /> {e.nome}
              </button>
              {proprias.has(e.id) && (
                <button
                  type="button"
                  aria-label={`Apagar a etiqueta ${e.nome}`}
                  onClick={async () => { if (await confirmar(`Apagar a etiqueta "${e.nome}"?`, "Ela sai de todos os pratos.", "Apagar")) removerEtiqueta(e.id); }}
                  className="-ml-1.5 grid size-7 place-items-center rounded-full opacity-60 hover:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </span>
          );
        })}
        {!criando && (
          <button type="button" onClick={() => setCriando(true)} className="flex items-center gap-1.5 rounded-full border border-dashed border-tinta/40 px-3 py-1.5 text-sm font-semibold">
            <Plus className="size-4" /> Nova etiqueta
          </button>
        )}
      </div>
      {criando && (
        <div className="mt-3 space-y-3 rounded-2xl border border-linha p-3">
          <div className="flex gap-2">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-fundo"><Icone nome={icone} className="size-5" /></span>
            <input autoFocus className={estiloInput} value={nome} maxLength={30} placeholder="Ex.: Sem açúcar, Porção grande, Da casa" onChange={(e) => setNome(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); criar(); } }} />
          </div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Ícone da etiqueta">
            {(Object.keys(ICONES) as NomeIcone[]).map((n) => (
              <button key={n} type="button" role="radio" aria-checked={icone === n} aria-label={n} onClick={() => setIcone(n)} className={`grid size-9 place-items-center rounded-lg border ${icone === n ? "border-tinta bg-tinta text-white" : "border-linha hover:bg-fundo"}`}>
                <Icone nome={n} className="size-4" />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={criar} disabled={!nome.trim()} className="rounded-xl bg-tinta px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Criar etiqueta</button>
            <button type="button" onClick={() => setCriando(false)} className="rounded-xl px-4 py-2 text-sm font-semibold text-suave">Cancelar</button>
          </div>
        </div>
      )}
      {dialogo}
    </div>
  );
}

function Editor({ inicial, salvar, remover }: { inicial: Produto; salvar: (p: Produto) => void; remover?: () => void }) {
  const { categorias } = useLoja();
  const [p, setP] = useState(inicial);
  const foto = useEnvioImagem();
  const m = (x: Partial<Produto>) => setP((v) => ({ ...v, ...x }));
  const mg = (gi: number, x: Partial<GrupoComplemento>) => m({ complementos: p.complementos.map((g, i) => (i === gi ? { ...g, ...x } : g)) });
  const num = (s: string) => Number(s.replace(",", ".")) || 0;

  return (
    <>
      <div className="space-y-4 overflow-y-auto px-5 py-5">
        <div className="flex gap-4">
          <label className="relative grid size-28 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-linha">
            {p.foto ? <Foto src={p.foto} emoji={p.emoji} className="size-full" /> : <ImagePlus className="size-7 text-suave" />}
            {foto.enviando && <span className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="size-6 animate-spin" /></span>}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => foto.enviar(e.target.files?.[0], 900, (url) => m({ foto: url }))} />
          </label>
          <div className="flex-1 space-y-3">
            <div className="grid grid-cols-[1fr_96px] gap-3">
              <Campo rotulo="Nome"><input className={estiloInput} value={p.nome} onChange={(e) => m({ nome: e.target.value })} /></Campo>
              <Campo rotulo="Código"><input className={`${estiloInput} font-mono`} value={p.codigo ?? ""} placeholder="—" onChange={(e) => m({ codigo: e.target.value.trim() || undefined })} /></Campo>
            </div>
            <input className={`${estiloInput} text-sm`} placeholder="ou cole o link de uma foto" value={p.foto?.startsWith("data:") || p.foto?.startsWith("/api/imagens/") ? "" : (p.foto ?? "")} onChange={(e) => m({ foto: e.target.value || undefined })} />
            {foto.erro && <p role="alert" className="text-sm font-semibold text-red-600">{foto.erro}</p>}
          </div>
        </div>
        <Campo rotulo="Descrição"><textarea rows={2} className={estiloInput} value={p.descricao} onChange={(e) => m({ descricao: e.target.value })} /></Campo>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Campo rotulo="Preço"><input inputMode="decimal" className={estiloInput} defaultValue={p.preco || ""} onChange={(e) => m({ preco: num(e.target.value) })} /></Campo>
          <Campo rotulo="Preço antigo"><input inputMode="decimal" className={estiloInput} defaultValue={p.precoAntigo ?? ""} onChange={(e) => m({ precoAntigo: num(e.target.value) || undefined })} /></Campo>
          <Campo rotulo="Serve"><input inputMode="numeric" className={estiloInput} value={p.serve} onChange={(e) => m({ serve: Math.max(1, num(e.target.value)) })} /></Campo>
          <Campo rotulo="Emoji"><input className={estiloInput} value={p.emoji} onChange={(e) => m({ emoji: e.target.value })} maxLength={4} /></Campo>
        </div>
        <Campo rotulo="Categoria">
          <select className={estiloInput} value={p.categoriaId} onChange={(e) => m({ categoriaId: e.target.value, outrasCategorias: p.outrasCategorias?.filter((x) => x !== e.target.value) })}>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        {categorias.length > 1 && (
          <div>
            <p className="mb-2 text-sm font-semibold">Também aparece em</p>
            <div className="flex flex-wrap gap-2">
              {categorias.filter((c) => c.id !== p.categoriaId).map((c) => {
                const sim = !!p.outrasCategorias?.includes(c.id);
                return (
                  <button key={c.id} type="button" aria-pressed={sim} onClick={() => m({ outrasCategorias: sim ? p.outrasCategorias!.filter((x) => x !== c.id) : [...(p.outrasCategorias ?? []), c.id] })}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${sim ? "border-tinta bg-tinta text-white" : "border-linha"}`}>
                    {sim ? <Check className="size-3.5" /> : <Plus className="size-3.5" />} {c.nome}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-suave">O mesmo prato em mais de um lugar, ex.: em “Lanches” e em “Promoção relâmpago”. Mudar o preço muda nos dois.</p>
          </div>
        )}
        <Etiquetas tags={p.tags} mudar={(tags) => m({ tags })} />

        <div className="space-y-3">
          <p className="text-sm font-semibold">Complementos (ponto da carne, adicionais, tamanho…)</p>
          {p.complementos.map((g, gi) => (
            <div key={g.id} className="space-y-2 rounded-2xl border border-linha p-3">
              <div className="flex gap-2">
                <input className={`${estiloInput} py-2`} value={g.nome} placeholder="Nome do grupo" onChange={(e) => mg(gi, { nome: e.target.value })} />
                <button onClick={() => m({ complementos: p.complementos.filter((_, i) => i !== gi) })} aria-label="Apagar grupo" className="px-2 text-suave hover:text-red-600"><Trash2 className="size-4" /></button>
              </div>
              <div className="flex gap-3 text-sm">
                <label className="flex items-center gap-2">Mínimo <input inputMode="numeric" className="w-14 rounded-lg border border-linha px-2 py-1" value={g.min} onChange={(e) => mg(gi, { min: num(e.target.value) })} /></label>
                <label className="flex items-center gap-2">Máximo <input inputMode="numeric" className="w-14 rounded-lg border border-linha px-2 py-1" value={g.max} onChange={(e) => mg(gi, { max: Math.max(1, num(e.target.value)) })} /></label>
              </div>
              {g.opcoes.map((o, oi) => (
                <div key={o.id} className="flex gap-2">
                  <input className="flex-1 rounded-lg border border-linha px-2 py-1.5 text-sm" value={o.nome} placeholder="Opção" onChange={(e) => mg(gi, { opcoes: g.opcoes.map((x, i) => (i === oi ? { ...x, nome: e.target.value } : x)) })} />
                  <input className="w-24 rounded-lg border border-linha px-2 py-1.5 text-sm" defaultValue={o.preco || ""} placeholder="+ R$" inputMode="decimal" onChange={(e) => mg(gi, { opcoes: g.opcoes.map((x, i) => (i === oi ? { ...x, preco: num(e.target.value) } : x)) })} />
                  <button onClick={() => mg(gi, { opcoes: g.opcoes.filter((_, i) => i !== oi) })} aria-label="Apagar opção" className="px-1 text-suave hover:text-red-600"><Trash2 className="size-4" /></button>
                </div>
              ))}
              <button onClick={() => mg(gi, { opcoes: [...g.opcoes, { id: novoId(), nome: "", preco: 0 }] })} className="text-sm font-semibold text-[var(--destaque)]">+ opção</button>
            </div>
          ))}
          <button
            onClick={() => m({ complementos: [...p.complementos, { id: novoId(), nome: "", min: 0, max: 1, opcoes: [{ id: novoId(), nome: "", preco: 0 }] }] })}
            className="flex items-center gap-1.5 text-sm font-bold"
          >
            <Plus className="size-4" /> Grupo de complementos
          </button>
        </div>
      </div>
      <div className="flex gap-2 border-t border-linha px-5 py-4">
        {remover && <button onClick={remover} className="rounded-2xl border border-linha px-4 font-semibold text-red-600">Apagar</button>}
        <button disabled={!p.nome.trim()} onClick={() => salvar({ ...p, nome: p.nome.trim() })} className="flex-1 rounded-2xl bg-tinta py-3.5 font-bold text-white disabled:opacity-40">Salvar</button>
      </div>
    </>
  );
}

const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

/** Quando a categoria aparece no cardápio: dias, horas e fim da promoção. */
function HorarioCategoria({ c, salvar }: { c: Categoria; salvar: (c: Categoria) => void }) {
  const [q, setQ] = useState<Quando>(c.quando ?? { dias: [0, 1, 2, 3, 4, 5, 6], de: "00:00", ate: "00:00" });
  const diaTodo = q.de === "00:00" && q.ate === "00:00";
  const relampago = (horas: number) => setQ({ dias: [0, 1, 2, 3, 4, 5, 6], de: "00:00", ate: "00:00", termina: agoraLocal(Date.now() + horas * 3600e3).dataHora });
  const visivel = categoriaVisivel({ ...c, quando: q });
  return (
    <div className="space-y-5 overflow-y-auto px-5 py-5">
      <div>
        <p className="mb-2 text-sm font-semibold">Promoção relâmpago</p>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 4].map((h) => (
            <button key={h} type="button" onClick={() => relampago(h)} className="flex items-center gap-1.5 rounded-full border border-linha px-3 py-1.5 text-sm font-semibold hover:bg-fundo">
              <Zap className="size-4" /> Por {h} hora{h > 1 ? "s" : ""} a partir de agora
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Dias da semana</p>
        <div className="flex flex-wrap gap-2">
          {ORDEM_DIAS.map((d) => {
            const sim = q.dias.includes(d);
            return (
              <button key={d} type="button" aria-pressed={sim} onClick={() => setQ({ ...q, dias: sim ? q.dias.filter((x) => x !== d) : [...q.dias, d] })}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${sim ? "border-tinta bg-tinta text-white" : "border-linha"}`}>
                {DIAS_CURTOS[d]}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={diaTodo} onChange={() => setQ({ ...q, ...(diaTodo ? { de: "18:00", ate: "20:00" } : { de: "00:00", ate: "00:00" }) })} /> O dia todo
        </label>
        {!diaTodo && (
          <div className="flex items-center gap-2 text-sm">
            Das <input type="time" aria-label="Aparece a partir de" className={`${estiloInput} w-32! py-1.5!`} value={q.de} onChange={(e) => e.target.value && setQ({ ...q, de: e.target.value })} />
            às <input type="time" aria-label="Some às" className={`${estiloInput} w-32! py-1.5!`} value={q.ate} onChange={(e) => e.target.value && setQ({ ...q, ate: e.target.value })} />
          </div>
        )}
      </div>
      <Campo rotulo="Termina em (opcional)">
        <div className="flex gap-2">
          <input type="datetime-local" className={estiloInput} value={q.termina ?? ""} onChange={(e) => setQ({ ...q, termina: e.target.value || undefined })} />
          {q.termina && <button type="button" onClick={() => setQ({ ...q, termina: undefined })} className="shrink-0 rounded-2xl border border-linha px-3 text-sm font-semibold">Sem fim</button>}
        </div>
      </Campo>
      <p className={`rounded-2xl px-4 py-3 text-sm ${visivel ? "bg-green-50 text-green-800" : "bg-fundo text-suave"}`}>
        {resumoQuando({ ...c, quando: q })}. {visivel ? "Com isso, a categoria está no cardápio agora." : "Com isso, a categoria fica escondida agora."}
      </p>
      <div className="flex gap-2">
        {c.quando && <button type="button" onClick={() => salvar({ ...c, quando: undefined })} className="rounded-2xl border border-linha px-5 py-3 font-semibold">Mostrar sempre</button>}
        <button type="button" disabled={!q.dias.length} onClick={() => salvar({ ...c, quando: q })} className="flex-1 rounded-2xl bg-tinta py-3 font-bold text-white disabled:opacity-40">Salvar horário</button>
      </div>
    </div>
  );
}

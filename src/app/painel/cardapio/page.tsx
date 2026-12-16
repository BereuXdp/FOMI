"use client";

import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Foto } from "@/components/Foto";
import { Campo, Folha, estiloInput, useDialogo } from "@/components/ui";
import { ROTULO_TAG, brl, novoId } from "@/lib/formato";
import { lerImagem } from "@/lib/imagem";
import { emitir } from "@/lib/integracoes";
import { useLoja } from "@/lib/store";
import type { GrupoComplemento, Produto, Tag } from "@/lib/tipos";

export default function GerenciarCardapio() {
  const { categorias, produtos, salvarProduto, removerProduto, salvarCategoria, removerCategoria, restaurarDemo } = useLoja();
  const [editando, setEditando] = useState<Produto | null>(null);
  const { perguntar, confirmar, dialogo } = useDialogo();

  const novoProduto = (categoriaId: string): Produto => ({
    id: novoId(), categoriaId, nome: "", descricao: "", preco: 0, emoji: "🍽️", serve: 1, tags: [], disponivel: true, complementos: [],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Cardápio</h1>
          <p className="text-suave">{produtos.length} produtos em {categorias.length} categorias.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/painel/importar" className="rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold">Importar cardápio</Link>
          <button
            onClick={async () => { const nome = await perguntar("Nova categoria", "", "Criar"); if (nome) salvarCategoria({ id: novoId(), nome }); }}
            className="flex items-center gap-1.5 rounded-full bg-tinta px-4 py-2 text-sm font-bold text-white"
          >
            <Plus className="size-4" /> Categoria
          </button>
        </div>
      </div>

      {categorias.map((c) => {
        const lista = produtos.filter((p) => p.categoriaId === c.id);
        return (
          <section key={c.id} className="rounded-3xl bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="flex-1 text-lg font-bold">{c.nome}</h2>
              <button onClick={async () => { const n = await perguntar("Renomear categoria", c.nome); if (n) salvarCategoria({ ...c, nome: n }); }} aria-label="Renomear categoria" className="grid size-8 place-items-center rounded-full hover:bg-fundo"><Pencil className="size-4" /></button>
              <button onClick={async () => (await confirmar(`Apagar "${c.nome}"?`, lista.length ? `${lista.length === 1 ? "O produto" : `Os ${lista.length} produtos`} dessa categoria também ${lista.length === 1 ? "será apagado" : "serão apagados"}.` : undefined, "Apagar")) && removerCategoria(c.id)} aria-label="Apagar categoria" className="grid size-8 place-items-center rounded-full text-suave hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
            </div>
            <ul className="divide-y divide-linha">
              {lista.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <Foto src={p.foto} emoji={p.emoji} className="size-14 shrink-0 rounded-xl" />
                  <button onClick={() => setEditando(p)} className="min-w-0 flex-1 text-left">
                    <p className="truncate font-semibold">{p.codigo && <span className="mr-1.5 rounded-md bg-fundo px-1.5 py-0.5 font-mono text-xs text-suave">{p.codigo}</span>}{p.nome}</p>
                    <p className="text-sm text-suave">{brl(p.preco)}{p.complementos.length ? ` · ${p.complementos.length} grupo(s) de complementos` : ""}</p>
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
              ))}
            </ul>
            <button onClick={() => setEditando(novoProduto(c.id))} className="mt-2 flex items-center gap-1.5 text-sm font-bold text-[#E8590C]"><Plus className="size-4" /> Adicionar produto</button>
          </section>
        );
      })}

      <button onClick={async () => (await confirmar("Voltar ao cardápio de exemplo?", "Isso apaga seu cardápio, a personalização e os pedidos.", "Restaurar")) && restaurarDemo()} className="text-sm text-suave underline">
        Restaurar dados de exemplo
      </button>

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

function Editor({ inicial, salvar, remover }: { inicial: Produto; salvar: (p: Produto) => void; remover?: () => void }) {
  const { categorias } = useLoja();
  const [p, setP] = useState(inicial);
  const m = (x: Partial<Produto>) => setP((v) => ({ ...v, ...x }));
  const mg = (gi: number, x: Partial<GrupoComplemento>) => m({ complementos: p.complementos.map((g, i) => (i === gi ? { ...g, ...x } : g)) });
  const num = (s: string) => Number(s.replace(",", ".")) || 0;

  return (
    <>
      <div className="space-y-4 overflow-y-auto px-5 py-5">
        <div className="flex gap-4">
          <label className="relative grid size-28 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-linha">
            {p.foto ? <Foto src={p.foto} emoji={p.emoji} className="size-full" /> : <ImagePlus className="size-7 text-suave" />}
            <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) m({ foto: await lerImagem(f) }); }} />
          </label>
          <div className="flex-1 space-y-3">
            <div className="grid grid-cols-[1fr_96px] gap-3">
              <Campo rotulo="Nome"><input className={estiloInput} value={p.nome} onChange={(e) => m({ nome: e.target.value })} /></Campo>
              <Campo rotulo="Código"><input className={`${estiloInput} font-mono`} value={p.codigo ?? ""} placeholder="—" onChange={(e) => m({ codigo: e.target.value.trim() || undefined })} /></Campo>
            </div>
            <input className={`${estiloInput} text-sm`} placeholder="ou cole o link de uma foto" value={p.foto?.startsWith("data:") ? "" : (p.foto ?? "")} onChange={(e) => m({ foto: e.target.value || undefined })} />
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
          <select className={estiloInput} value={p.categoriaId} onChange={(e) => m({ categoriaId: e.target.value })}>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
        <div>
          <p className="mb-2 text-sm font-semibold">Etiquetas</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ROTULO_TAG) as Tag[]).map((t) => {
              const on = p.tags.includes(t);
              return (
                <button key={t} onClick={() => m({ tags: on ? p.tags.filter((x) => x !== t) : [...p.tags, t] })} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${on ? "border-tinta bg-tinta text-white" : "border-linha"}`}>
                  {ROTULO_TAG[t]}
                </button>
              );
            })}
          </div>
        </div>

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
              <button onClick={() => mg(gi, { opcoes: [...g.opcoes, { id: novoId(), nome: "", preco: 0 }] })} className="text-sm font-semibold text-[#E8590C]">+ opção</button>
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

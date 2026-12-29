"use client";

import { ArrowLeft, ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { AnuncioAdmin } from "@/app/api/admin/anuncios/route";
import { ArteAnuncio } from "@/components/Anuncio";
import { FomiLogo } from "@/components/Logo";
import { Campo, Folha, estiloInput, useDialogo } from "@/components/ui";
import { ANUNCIO_NOVO, ONDE, type Anuncio, type Onde } from "@/lib/anuncios";
import { api } from "@/lib/api";
import { useEnvioImagem } from "@/lib/imagem";

const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const situacao = (a: Anuncio) => (!a.ativo ? "Pausada" : a.ate && a.ate < hoje() ? "Encerrada" : !a.noCardapio && !a.noPainel ? "Sem lugar para aparecer" : "No ar");

/** Espaço de publicidade: o que aparece nos cardápios do plano Grátis e no painel dos donos. */
export default function Propagandas() {
  const [lista, setLista] = useState<AnuncioAdmin[] | null>(null);
  const [erro, setErro] = useState("");
  const [editando, setEditando] = useState<Anuncio | null>(null);
  const { confirmar, dialogo } = useDialogo();
  const buscar = useCallback(() => api<AnuncioAdmin[]>("/api/admin/anuncios").then((l) => { setLista(l); setErro(""); }, (e) => setErro(e.message)), []);
  useEffect(() => { buscar(); }, [buscar]);
  const fechar = useCallback(() => setEditando(null), []);

  const fazer = async (metodo: string, corpo: object) => {
    try { await api("/api/admin/anuncios", metodo, corpo); await buscar(); } catch (e) { setErro(e instanceof Error ? e.message : "Não deu certo."); }
  };

  return (
    <div className="visual-marca min-h-dvh">
      <header className="flex items-center gap-4 border-b border-linha bg-white px-4 py-3 sm:px-8">
        <FomiLogo tamanho={28} />
        <span className="rounded-full bg-tinta px-2.5 py-1 text-xs font-bold text-white">Admin</span>
        <Link href="/admin" className="ml-auto flex items-center gap-1.5 text-sm font-semibold"><ArrowLeft className="size-4" /> Contas</Link>
      </header>
      <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-extrabold">Propagandas</h1>
            <p className="max-w-[60ch] text-suave">Aparecem nos cardápios do plano Grátis e no painel dos donos. No cardápio é uma por visita, sorteada entre as que estão no ar.</p>
          </div>
          {lista && <button onClick={() => setEditando(ANUNCIO_NOVO)} className="flex items-center gap-2 rounded-2xl bg-tinta px-4 py-2.5 text-sm font-bold text-white"><Plus className="size-4" /> Nova propaganda</button>}
        </div>
        {erro && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{erro}</p>}
        {lista && !lista.length && <p className="rounded-3xl bg-white p-10 text-center text-suave">Nenhuma propaganda ainda. Crie a primeira.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {lista?.map((a) => {
            const { cliques, ...dados } = a;
            const s = situacao(a);
            return (
              <article key={a.id} className="overflow-hidden rounded-3xl bg-white shadow-sm">
                <div className={s === "No ar" ? "" : "opacity-45"}><ArteAnuncio a={a} /></div>
                <div className="space-y-3 p-4">
                  <div className="flex items-center gap-2">
                    <b className="min-w-0 flex-1 truncate">{a.nome}</b>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${s === "No ar" ? "bg-green-50 text-green-800" : "bg-fundo text-suave"}`}>{s}{s === "No ar" && a.ate ? ` até ${a.ate.split("-").reverse().join("/")}` : ""}</span>
                  </div>
                  <p className="truncate text-sm text-suave">{a.link}</p>
                  <p className="text-sm"><b className="tabular-nums">{Object.values(cliques).reduce((x, n) => x + n, 0)} cliques em 30 dias</b>
                    <span className="block text-suave">{(Object.keys(ONDE) as Onde[]).map((o) => `${ONDE[o]}: ${cliques[o] ?? 0}`).join(" · ")}</span></p>
                  <div className="flex gap-2">
                    <button onClick={() => setEditando(dados)} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-linha py-2 text-sm font-semibold"><Pencil className="size-4" /> Editar</button>
                    <button onClick={() => fazer("PUT", { ...dados, ativo: !a.ativo })} className="flex-1 rounded-full border border-linha py-2 text-sm font-semibold">{a.ativo ? "Pausar" : "Colocar no ar"}</button>
                    <button aria-label={`Apagar ${a.nome}`} onClick={async () => (await confirmar(`Apagar a propaganda “${a.nome}”?`, "Para tirar só por um tempo, use Pausar.", "Apagar")) && fazer("DELETE", { id: a.id })} className="grid size-10 place-items-center rounded-full text-suave hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
      <Folha aberta={!!editando} fechar={fechar} titulo={editando?.id ? "Editar propaganda" : "Nova propaganda"}>
        {editando && <Editor inicial={editando} salvou={() => { fechar(); buscar(); }} />}
      </Folha>
      {dialogo}
    </div>
  );
}

function Editor({ inicial, salvou }: { inicial: Anuncio; salvou: () => void }) {
  const [a, setA] = useState(inicial);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const foto = useEnvioImagem("/api/admin/imagens");
  const logo = useEnvioImagem("/api/admin/imagens");
  const mudar = (x: Partial<Anuncio>) => setA((v) => ({ ...v, ...x }));
  const texto = (k: "nome" | "titulo" | "texto" | "link" | "botao", max: number, placeholder: string) => (
    <input className={estiloInput} maxLength={max} value={a[k]} placeholder={placeholder} onChange={(e) => mudar({ [k]: e.target.value })} />
  );
  const imagem = (k: "foto" | "logo", envio: ReturnType<typeof useEnvioImagem>, largura: number, t: string) => (
    <div className="flex items-center gap-2">
      <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-linha p-3 text-sm font-semibold">
        {a[k] ? <img src={a[k]} alt="" className="h-10 max-w-24 rounded object-contain" /> : <ImagePlus className="size-5 text-suave" />}
        {envio.enviando ? "Enviando…" : a[k] ? "Trocar" : t}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; envio.enviar(f, largura, (url) => mudar({ [k]: url }), k === "logo"); }} />
      </label>
      {a[k] && <button type="button" aria-label="Tirar imagem" onClick={() => mudar({ [k]: "" })} className="grid size-10 place-items-center rounded-full text-suave hover:bg-fundo"><X className="size-4" /></button>}
    </div>
  );
  const marcar = (k: "noCardapio" | "noPainel" | "ativo", t: string) => (
    <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={a[k]} onChange={() => mudar({ [k]: !a[k] })} /> {t}</label>
  );
  const salvar = async () => {
    setSalvando(true);
    setErro("");
    try { await api("/api/admin/anuncios", "PUT", a); salvou(); } catch (e) { setErro(e instanceof Error ? e.message : "Não deu para salvar."); setSalvando(false); }
  };
  return (
    <form className="space-y-4 overflow-y-auto px-5 py-5" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      <div className="overflow-hidden rounded-2xl"><ArteAnuncio a={{ ...a, titulo: a.titulo || "O título aparece aqui", nome: a.nome || "Marca" }} /></div>
      <Campo rotulo="Quem anuncia">{texto("nome", 40, "Ex.: Trokdo")}</Campo>
      <Campo rotulo="Título">{texto("titulo", 80, "Ex.: Faça o cliente voltar com cashback")}</Campo>
      <Campo rotulo="Link">{texto("link", 500, "https://")}</Campo>
      <Campo rotulo="Texto do botão">{texto("botao", 24, "Saiba mais")}</Campo>
      <Campo rotulo="Explicação curta (só no painel do dono)">{texto("texto", 200, "")}</Campo>
      <div>
        <p className="mb-1.5 text-sm font-semibold">Imagem do banner (opcional)</p>
        {imagem("foto", foto, 1400, "Enviar imagem")}
        <p className="mt-2 text-xs text-suave">Deitada, 1200 × 600 px, com o canto de baixo à direita livre para o botão. Sem imagem, vira um cartão colorido com o título.</p>
      </div>
      {!a.foto && (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div><p className="mb-1.5 text-sm font-semibold">Logo (opcional)</p>{imagem("logo", logo, 400, "Enviar logo")}</div>
          <Campo rotulo="Cor do cartão"><input type="color" value={a.cor} onChange={(e) => mudar({ cor: e.target.value })} className="h-14 w-24 cursor-pointer rounded-xl border border-linha" /></Campo>
        </div>
      )}
      <Campo rotulo="Último dia no ar (opcional)"><input type="date" className={estiloInput} value={a.ate} onChange={(e) => mudar({ ate: e.target.value })} /></Campo>
      <div className="space-y-2 rounded-2xl bg-fundo p-4">
        {marcar("noCardapio", "Mostrar nos cardápios (quem está no restaurante)")}
        {marcar("noPainel", "Mostrar no painel (donos de restaurante)")}
        {marcar("ativo", "No ar")}
      </div>
      {(erro || foto.erro || logo.erro) && <p role="alert" className="text-sm font-semibold text-red-600">{erro || foto.erro || logo.erro}</p>}
      <button disabled={salvando || foto.enviando || logo.enviando} className="w-full rounded-2xl bg-tinta py-3 font-bold text-white disabled:opacity-40">{salvando ? "Salvando…" : "Salvar"}</button>
    </form>
  );
}

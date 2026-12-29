"use client";

import { ArrowDown, ArrowUp, ImagePlus, Pencil, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { CriarBanner } from "@/components/CriarBanner";
import { DestinoBanner, LugarBanner } from "@/components/DestinoBanner";
import { Campo, Folha, estiloInput, useDialogo } from "@/components/ui";
import { botaoBanner, novoId } from "@/lib/formato";
import { useEnvioImagem } from "@/lib/imagem";
import type { Banner, Categoria, Loja, Produto } from "@/lib/tipos";

type Props = { loja: Loja; salvarLoja: (x: Partial<Loja>) => void };

const MAX_BANNERS = 5;
const PAGAMENTOS = ["Pix", "Dinheiro", "Crédito", "Débito", "Visa", "Mastercard", "Elo", "American Express", "Hipercard", "Vale-refeição"];

/** Banners do topo do cardápio: foto, para onde leva e ordem. */
export function EditarBanners({ loja, salvarLoja, categorias, produtos, rascunhar }: Props & { categorias: Categoria[]; produtos: Produto[]; rascunhar?: (b: Banner | null) => void }) {
  const banners = loja.banners ?? [];
  const envio = useEnvioImagem();
  const [editor, setEditor] = useState<{ banner?: Banner } | null>(null);
  const { confirmar, dialogo } = useDialogo();
  const fecharEditor = useCallback(() => setEditor(null), []);
  // o que foi editado enquanto a foto subia não se perde
  const atuais = useRef(banners);
  atuais.current = banners;
  const salvar = (b: Banner[]) => salvarLoja({ banners: b });
  const mudar = (id: string, x: Partial<Banner>) => salvar(banners.map((b) => (b.id === id ? { ...b, ...x } : b)));
  const apagar = async (b: Banner, i: number) => {
    if (await confirmar(`Apagar o banner ${i + 1}?`, "Ele sai do cardápio quando você clicar em Salvar.", "Apagar")) salvar(atuais.current.filter((x) => x.id !== b.id));
  };
  // a ordem só conta entre os do mesmo lugar
  const vizinho = (i: number, passo: number) => {
    for (let j = i + passo; banners[j]; j += passo) if (banners[j].lugar === banners[i].lugar) return j;
    return -1;
  };
  const mover = (i: number, passo: number) => {
    const n = [...banners], j = vizinho(i, passo);
    [n[i], n[j]] = [n[j], n[i]];
    salvar(n);
  };
  const botao = "grid size-9 place-items-center rounded-full text-suave hover:bg-fundo disabled:opacity-30";
  return (
    <div className="space-y-3">
      {banners.map((b, i) => {
        return (
          <div key={b.id} className="space-y-3 rounded-2xl border border-linha p-3">
            <div className="flex items-center gap-3">
              <img src={b.foto} alt="" className="aspect-[2/1] w-32 rounded-xl object-cover" />
              <span className="flex-1 whitespace-nowrap text-sm font-semibold">Banner {i + 1}</span>
              {(vizinho(i, -1) >= 0 || vizinho(i, 1) >= 0) && (
                <span className="flex">
                  <button type="button" aria-label={`Subir banner ${i + 1}`} disabled={vizinho(i, -1) < 0} onClick={() => mover(i, -1)} className={botao}><ArrowUp className="size-4" /></button>
                  <button type="button" aria-label={`Descer banner ${i + 1}`} disabled={vizinho(i, 1) < 0} onClick={() => mover(i, 1)} className={botao}><ArrowDown className="size-4" /></button>
                </span>
              )}
            </div>
            <div className="flex gap-2">
              {b.arte && <button type="button" onClick={() => setEditor({ banner: b })} className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border py-2 text-sm font-semibold border-linha hover:bg-fundo"><Pencil className="size-4" /> Editar arte</button>}
              <button type="button" aria-label={`Apagar banner ${i + 1}`} onClick={() => apagar(b, i)} className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border py-2 text-sm font-semibold border-red-200 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /> Apagar</button>
            </div>
            <Campo rotulo="O que está escrito nele (para quem usa leitor de tela)">
              <input className={estiloInput} value={b.titulo ?? ""} placeholder="Ex.: Terça em dobro" onChange={(e) => mudar(b.id, { titulo: e.target.value })} />
            </Campo>
            <LugarBanner lugar={b.lugar} mudar={(lugar) => mudar(b.id, { lugar })} />
            <DestinoBanner key={b.foto} link={b.link} mudar={(link) => mudar(b.id, { link: link || undefined })} categorias={categorias} produtos={produtos} />
            {b.link && (
              <Campo rotulo="Texto do botão">
                <input className={estiloInput} maxLength={24} value={b.botao ?? ""} placeholder={botaoBanner(b.link)} onChange={(e) => mudar(b.id, { botao: e.target.value || undefined })} />
              </Campo>
            )}
          </div>
        );
      })}
      {banners.length < MAX_BANNERS ? (
        <>
        <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setEditor({})} className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-tinta px-4 py-3 text-sm font-bold text-white"><Sparkles className="size-4" /> Criar banner</button>
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-linha px-4 py-3 text-sm font-semibold">
          <ImagePlus className="size-4" /> {envio.enviando ? "Enviando…" : "Já tenho a imagem"}
          <input type="file" accept="image/*" className="sr-only" disabled={envio.enviando} onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            envio.enviar(f, 1400, (foto) => salvar([...atuais.current, { id: novoId(), foto }]));
          }} />
        </label>
        </div>
        </>
      ) : <p className="text-sm text-suave">Chegou no limite de {MAX_BANNERS} banners. Apague um para colocar outro.</p>}
      {envio.erro && <p role="alert" className="text-sm font-semibold text-red-600">{envio.erro}</p>}
      <p className="rounded-xl bg-fundo px-3 py-2 text-xs leading-relaxed text-suave">Se já tiver a imagem: deitada, ideal <b>1200 × 600 px</b>. Deixe o canto de baixo à direita livre: é onde fica o botão. Com mais de um, eles passam sozinhos.</p>
      {dialogo}
      <Folha aberta={!!editor} fechar={fecharEditor} titulo={editor?.banner ? "Editar banner" : "Criar banner"} largura="max-w-3xl" fora={rascunhar ? "xl:pr-[476px]" : ""}>
        {editor && (
          <CriarBanner rascunhar={rascunhar} fonteLoja={loja.fonte} inicial={editor.banner} produtos={produtos} categorias={categorias} pronto={(b) => {
            const lista = atuais.current;
            salvar(lista.some((x) => x.id === b.id) ? lista.map((x) => (x.id === b.id ? b : x)) : [...lista, b]);
            fecharEditor();
          }} />
        )}
      </Folha>
    </div>
  );
}

/** Wi-Fi e formas de pagamento, que aparecem em "Informações da casa". */
export function EditarInfo({ loja, salvarLoja }: Props) {
  const [outra, setOutra] = useState("");
  const wifi = loja.wifi ?? { rede: "", senha: "" };
  const pagos = loja.pagamentos ?? [];
  const alternar = (p: string) => salvarLoja({ pagamentos: pagos.includes(p) ? pagos.filter((x) => x !== p) : [...pagos, p] });
  const somar = () => {
    const p = outra.trim();
    if (p && !pagos.includes(p)) salvarLoja({ pagamentos: [...pagos, p] });
    setOutra("");
  };
  return (
    <>
      <div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Nome da rede Wi-Fi"><input className={estiloInput} value={wifi.rede} onChange={(e) => salvarLoja({ wifi: { ...wifi, rede: e.target.value } })} /></Campo>
          <Campo rotulo="Senha do Wi-Fi"><input className={estiloInput} autoComplete="off" value={wifi.senha} onChange={(e) => salvarLoja({ wifi: { ...wifi, senha: e.target.value } })} /></Campo>
        </div>
        <p className="mt-2 rounded-xl bg-fundo px-3 py-2 text-xs leading-relaxed text-suave">Qualquer pessoa com o link do cardápio vê essa senha. Use a rede dos <b>clientes</b>, nunca a do caixa. Sem o nome da rede, o Wi-Fi não aparece.</p>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Formas de pagamento</p>
        <div className="flex flex-wrap gap-2">
          {[...PAGAMENTOS, ...pagos.filter((p) => !PAGAMENTOS.includes(p))].map((p) => (
            <button key={p} type="button" aria-pressed={pagos.includes(p)} onClick={() => alternar(p)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${pagos.includes(p) ? "border-tinta bg-tinta text-white" : "border-linha text-suave"}`}>{p}</button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input aria-label="Outra forma de pagamento" className={estiloInput} value={outra} placeholder="Outra, ex.: Alelo" onChange={(e) => setOutra(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), somar())} />
          <button type="button" onClick={somar} disabled={!outra.trim()} className="shrink-0 rounded-xl border border-linha px-4 text-sm font-semibold disabled:opacity-40">Adicionar</button>
        </div>
      </div>
    </>
  );
}

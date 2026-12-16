"use client";

import { ImagePlus, Monitor, Smartphone } from "lucide-react";
import { useState } from "react";
import { Campo, estiloInput } from "@/components/ui";
import { useEnvioImagem } from "@/lib/imagem";
import { useLoja } from "@/lib/store";
import type { Recursos, Tema } from "@/lib/tipos";

const CORES = ["#E8590C", "#E03131", "#C2255C", "#9C36B5", "#1971C2", "#0C8599", "#2F9E44", "#5C940D", "#E67700", "#1A1A1A"];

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

export default function Personalizar() {
  const logo = useEnvioImagem();
  const capa = useEnvioImagem();
  const { loja, salvarLoja } = useLoja();
  const [tela, setTela] = useState<"celular" | "pc">("celular");
  const tema = (t: Partial<Tema>) => salvarLoja({ tema: { ...loja.tema, ...t } });
  const recurso = (r: keyof Recursos) => salvarLoja({ recursos: { ...loja.recursos, [r]: !loja.recursos[r] } });
  const num = (s: string) => Number(s.replace(",", ".")) || 0;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Personalizar</h1>
          <p className="text-suave">Tudo muda na hora na prévia ao lado.</p>
        </div>

        <Bloco titulo="Marca">
          <div className="flex gap-4">
            <label className="relative grid size-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl text-4xl" style={{ background: loja.cor }}>
              {loja.logo ? <img src={loja.logo} alt="" className="size-full object-cover" /> : loja.logoEmoji}
              <span className="absolute inset-x-0 bottom-0 bg-black/50 py-0.5 text-center text-[10px] font-bold text-white">{logo.enviando ? "Enviando…" : "Trocar logo"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => logo.enviar(e.target.files?.[0], 400, (url) => salvarLoja({ logo: url }))} />
            </label>
            <div className="flex-1 space-y-3">
              <Campo rotulo="Nome da loja"><input className={estiloInput} value={loja.nome} onChange={(e) => salvarLoja({ nome: e.target.value })} /></Campo>
              {loja.logo && <button onClick={() => salvarLoja({ logo: undefined })} className="text-sm text-suave underline">Usar emoji no lugar da logo</button>}
            </div>
          </div>
          <Campo rotulo="Descrição curta"><input className={estiloInput} value={loja.descricao} onChange={(e) => salvarLoja({ descricao: e.target.value })} /></Campo>
          <div>
            <p className="mb-2 text-sm font-semibold">Cor principal</p>
            <div className="flex flex-wrap items-center gap-2">
              {CORES.map((c) => (
                <button key={c} aria-label={c} onClick={() => salvarLoja({ cor: c })} className={`size-9 rounded-full ${loja.cor.toLowerCase() === c.toLowerCase() ? "ring-4 ring-black/20 ring-offset-2" : ""}`} style={{ background: c }} />
              ))}
              <label className="flex items-center gap-2 rounded-full border border-linha px-3 py-1.5 text-sm">
                Outra <input type="color" value={loja.cor} onChange={(e) => salvarLoja({ cor: e.target.value })} className="size-6 cursor-pointer rounded-full border-0 bg-transparent" />
              </label>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Foto de capa</p>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-linha p-3">
              {loja.capa ? <img src={loja.capa} alt="" className="h-16 w-28 rounded-xl object-cover" /> : <ImagePlus className="size-6 text-suave" />}
              <span className="text-sm font-semibold">{capa.enviando ? "Enviando…" : "Enviar outra imagem"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => capa.enviar(e.target.files?.[0], 1400, (url) => salvarLoja({ capa: url }))} />
            </label>
            {(logo.erro || capa.erro) && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{logo.erro || capa.erro}</p>}
          </div>
        </Bloco>

        <Bloco titulo="Aparência">
          <Campo rotulo="Como mostrar os produtos">
            <Opcoes valor={loja.tema.layout} mudar={(v) => tema({ layout: v })} opcoes={[["lista", "Lista com foto"], ["grade", "Grade"], ["destaque", "Fotos grandes"]]} />
          </Campo>
          <Campo rotulo="Fonte">
            <Opcoes valor={loja.tema.fonte} mudar={(v) => tema({ fonte: v })} opcoes={[["moderna", "Moderna"], ["classica", "Clássica"], ["arredondada", "Arredondada"]]} />
          </Campo>
          <Campo rotulo="Fundo">
            <Opcoes valor={loja.tema.fundo} mudar={(v) => tema({ fundo: v })} opcoes={[["claro", "Claro"], ["creme", "Creme"], ["escuro", "Escuro"]]} />
          </Campo>
          <Campo rotulo="Cantos">
            <Opcoes valor={loja.tema.cantos} mudar={(v) => tema({ cantos: v })} opcoes={[["arredondado", "Arredondados"], ["reto", "Retos"]]} />
          </Campo>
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
            <Campo rotulo="Horário"><input className={estiloInput} value={loja.horario} onChange={(e) => salvarLoja({ horario: e.target.value })} /></Campo>
            <Campo rotulo="WhatsApp da loja (com DDI)"><input className={estiloInput} value={loja.whatsapp} onChange={(e) => salvarLoja({ whatsapp: e.target.value.replace(/\D/g, "") })} /></Campo>
            <Campo rotulo="Tempo de entrega"><input className={estiloInput} value={loja.tempoEntrega} onChange={(e) => salvarLoja({ tempoEntrega: e.target.value })} /></Campo>
            <Campo rotulo="Taxa de entrega (R$)"><input inputMode="decimal" className={estiloInput} defaultValue={loja.taxaEntrega} onChange={(e) => salvarLoja({ taxaEntrega: num(e.target.value) })} /></Campo>
            <Campo rotulo="Pedido mínimo (R$)"><input inputMode="decimal" className={estiloInput} defaultValue={loja.pedidoMinimo} onChange={(e) => salvarLoja({ pedidoMinimo: num(e.target.value) })} /></Campo>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={loja.aceitaRetirada} onChange={() => salvarLoja({ aceitaRetirada: !loja.aceitaRetirada })} /> Aceita retirada no local
          </label>
        </Bloco>
      </div>

      <div className="xl:sticky xl:top-8 xl:h-[calc(100dvh-4rem)]">
        <div className="mb-3 flex justify-center gap-2">
          <button onClick={() => setTela("celular")} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${tela === "celular" ? "bg-tinta text-white" : "bg-white"}`}><Smartphone className="size-4" /> Celular</button>
          <button onClick={() => setTela("pc")} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${tela === "pc" ? "bg-tinta text-white" : "bg-white"}`}><Monitor className="size-4" /> Computador</button>
        </div>
        <div className={`mx-auto overflow-hidden border-8 border-tinta bg-white shadow-xl ${tela === "celular" ? "h-[720px] max-h-[calc(100%-3rem)] w-[375px] rounded-[2.5rem]" : "h-[600px] w-full rounded-2xl"}`}>
          <iframe src={`/loja/${loja.slug}`} title="Prévia do cardápio" className="size-full" />
        </div>
      </div>
    </div>
  );
}

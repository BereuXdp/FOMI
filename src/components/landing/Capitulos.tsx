"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChartNoAxesColumn, FileUp, Palette, QrCode, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Revelar, Titulo, useReduzir } from "./Movimento";
import { CartaoQr, Comida, type NomeComida } from "./Pecas";

const EASE = [0.23, 1, 0.32, 1] as const;
const CAPITULOS: { id: string; nome: string; icone: LucideIcon; frase: string }[] = [
  { id: "importar", nome: "Importar", icone: FileUp, frase: "PDF, planilha ou o texto do WhatsApp. O sistema separa os pratos e os preços, e você só confere." },
  { id: "temas", nome: "Personalizar", icone: Palette, frase: "Seis temas, com as suas cores, a sua fonte, a logo e a capa. Trocar não muda o link nem o QR code." },
  { id: "publicar", nome: "Publicar", icone: QrCode, frase: "O cliente abre no navegador do celular, sem baixar aplicativo." },
  { id: "acompanhar", nome: "Acompanhar", icone: ChartNoAxesColumn, frase: "Veja quantas pessoas abriram o cardápio, os horários de pico e o que dá mais fome." },
];

export function Capitulos() {
  return (
    <>
      <Capitulo i={0}><Importar /></Capitulo>
      <Capitulo i={1}><Temas /></Capitulo>
      <Capitulo i={2}><Pilha /></Capitulo>
      <Capitulo i={3}><Podio /></Capitulo>
      <Marcador />
    </>
  );
}

function Capitulo({ i, children }: { i: number; children: ReactNode }) {
  const { id, nome, icone: Icone, frase } = CAPITULOS[i];
  return (
    <section id={id} className="lateral scroll-mt-10 py-20 lg:py-28">
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-3 sm:gap-5">
          <Revelar efeito="zoom" className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#111] text-white sm:size-16 sm:rounded-[14px] lg:size-20"><Icone className="size-1/2" strokeWidth={1.5} /></Revelar>
          <Titulo texto={nome} className="titulo-gigante text-[clamp(2.75rem,6.6vw,6.5rem)]" />
        </div>
        <Revelar className="mt-5 max-w-xl text-lg leading-snug text-suave text-balance lg:text-xl">{frase}</Revelar>
      </div>
      <div className="mt-12 lg:mt-16">{children}</div>
    </section>
  );
}

/** Atalho entre os capítulos, no canto, só enquanto a pessoa está neles. */
function Marcador() {
  const [ativo, setAtivo] = useState<string | null>(null);
  useEffect(() => {
    const ver = () => {
      const meio = innerHeight / 2;
      setAtivo(CAPITULOS.find(({ id }) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.top <= meio && r.bottom > meio; })?.id ?? null);
    };
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);
  return (
    <AnimatePresence>
      {ativo && (
        <motion.nav aria-label="Capítulos" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed bottom-24 right-3.5 z-30 hidden w-[122px] gap-1.5 xl:grid">
          {CAPITULOS.map((c) => (
            <a key={c.id} href={`#${c.id}`} aria-current={ativo === c.id ? "true" : undefined} className={`rounded-lg border bg-white py-2.5 text-center text-[15px] transition-colors ${ativo === c.id ? "border-pimenta" : "border-linha text-suave hover:text-tinta"}`}>{c.nome}</a>
          ))}
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

const LIDOS: [string, NomeComida, string, string][] = [
  ["x-burguer da casa 32,90", "burger", "X-Burguer da casa", "32,90"],
  ["batata frita G - 22.90", "batata", "Batata frita G", "22,90"],
  ["PIZZA pepperoni (fatia) 14", "pizza", "Pizza pepperoni, fatia", "14,00"],
  ["niguiri salmao 18,00", "sushi", "Niguiri de salmão", "18,00"],
  ["refri 500ml.....9,00", "refri", "Refrigerante 500 ml", "9,00"],
];

function Importar() {
  const reduzir = useReduzir();
  return (
    <Revelar className="painel bg-[linear-gradient(115deg,#ffd3c7,#ffe2d4_55%,#ffe9a8)] px-4 py-10 sm:px-10 lg:py-24">
      <motion.div initial="fora" whileInView="dentro" viewport={{ once: true, amount: 0.4 }} className="mx-auto grid max-w-5xl gap-3 lg:grid-cols-[1fr_1.15fr]">
        <div className="rounded-[14px] bg-white/55 p-6 lg:p-8">
          <p className="text-suave">O que você manda</p>
          <ul className="mt-4 space-y-1.5 text-lg lg:mt-6 lg:space-y-0">
            {LIDOS.map(([bruto], i) => (
              <li key={bruto} className="relative flex items-center lg:h-[76px]">
                <span className="relative px-2 py-1">
                  <motion.span aria-hidden variants={{ fora: { transform: "scaleX(0)" }, dentro: { transform: "scaleX(1)" } }} transition={{ duration: reduzir ? 0 : 0.35, ease: EASE, delay: reduzir ? 0 : 0.3 + i * 0.28 }} className="absolute inset-0 origin-left rounded bg-white" />
                  <span className="relative">{bruto}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[14px] bg-white p-6 lg:p-8">
          <p className="text-suave">O que aparece pronto</p>
          <ul className="mt-4 divide-y divide-linha lg:mt-6">
            {LIDOS.map(([, id, nome, preco], i) => (
              <motion.li key={id} variants={{ fora: { opacity: 0, transform: reduzir ? "none" : "translateX(-28px)" }, dentro: { opacity: 1, transform: "translateX(0px)" } }} transition={{ duration: 0.5, ease: EASE, delay: reduzir ? 0 : 0.5 + i * 0.28 }} className="flex h-[76px] items-center gap-4 text-lg leading-tight">
                <Comida nome={id} className="size-14 shrink-0" />{nome}<span className="ml-auto shrink-0 tabular-nums">R$ {preco}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>
    </Revelar>
  );
}

const TEMAS = [
  ["delivery", "Delivery", "Fotos grandes, jeito de aplicativo."],
  ["gourmet", "Gourmet", "Letras finas e preços pontilhados."],
  ["noturno", "Noturno", "Fundo escuro na cor da loja."],
  ["vitrine", "Vitrine", "Fotos grandes, em mosaico."],
  ["bistro", "Bistrô", "Papel creme, tudo centralizado."],
  ["minimalista", "Minimalista", "Branco e limpo, foto pequena."],
];

function Temas() {
  const [ativo, setAtivo] = useState(0);
  return (
    <Revelar className="painel grid gap-8 bg-[linear-gradient(115deg,#b9dcff,#bfeee6_60%,#c9f7d2)] px-4 pt-8 sm:px-10 lg:h-[700px] lg:grid-cols-2 lg:gap-0 lg:px-20 lg:pt-0">
      <div className="flex flex-col justify-center">
        <div role="group" aria-label="Temas" className="flex flex-wrap gap-1.5 lg:flex-col lg:items-start lg:gap-0">
          {TEMAS.map(([arq, nome], i) => (
            <button key={arq} type="button" aria-pressed={i === ativo} onClick={() => setAtivo(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setAtivo(i)}
              className={`rounded-lg px-3.5 py-2 text-left transition-colors duration-200 max-lg:border lg:px-0 lg:py-1 lg:text-[clamp(2rem,3.2vw,3.25rem)] lg:leading-[1.15] lg:tracking-[-0.03em] ${i === ativo ? "border-pimenta bg-white lg:bg-transparent" : "border-black/15 lg:text-black/55"}`}>
              {nome}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-5 text-lg lg:mt-8 lg:text-xl">{TEMAS[ativo][2]}</p>
      </div>
      <div className="relative mx-auto h-[440px] w-[290px] self-end overflow-hidden rounded-t-[46px] bg-[#111] p-2.5 pb-0 lg:h-[610px] lg:w-[350px]">
        <div className="relative h-full overflow-hidden rounded-t-[37px]">
          {TEMAS.map(([arq, nome], i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={arq} src={`/landing/${arq}.jpg`} alt={i === ativo ? `Cardápio de exemplo no tema ${nome}` : ""} aria-hidden={i !== ativo} className={`absolute inset-0 w-full transition-opacity duration-300 ease-out ${i === ativo ? "opacity-100" : "opacity-0"}`} />
          ))}
        </div>
      </div>
    </Revelar>
  );
}

/** Três cartões que grudam no topo e vão se empilhando com a rolagem. */
function Pilha() {
  return (
    <ul className="space-y-5">
      <Carta i={0} className="bg-white" titulo="Link e QR code" texto="Escolha o final do link, coloque na bio do Instagram e imprima o QR code para a mesa.">
        <CartaoQr className="w-52 -rotate-6 border border-linha lg:w-72" />
      </Carta>
      <Carta i={1} className="bg-[#111] text-white" titulo="Assistente" texto="Tira as dúvidas do cliente e recomenda pratos fazendo perguntas.">
        <div className="w-full max-w-md space-y-2.5 text-lg">
          <p className="ml-auto w-fit rounded-[14px] bg-white/15 px-5 py-3">Quero algo para dividir em dois</p>
          <p className="w-fit rounded-[14px] bg-white px-5 py-3 text-[#111]">Doce ou salgado?</p>
          <p className="ml-auto w-fit rounded-[14px] bg-white/15 px-5 py-3">Salgado</p>
          <p className="flex w-fit items-center gap-3 rounded-[14px] bg-white py-2 pl-3 pr-5 text-[#111]"><Comida nome="batata" className="size-14" />Batata frita G, R$ 22,90</p>
        </div>
      </Carta>
      <Carta i={2} className="bg-[#ffd2b0]" titulo="Pratos em tela cheia" texto="O cliente desliza pelos pratos como no Instagram.">
        <div className="flex w-full justify-center gap-3">
          {([["pizza", "#ffb8a6"], ["donut", "#fff"], ["sushi", "#b9dcff"]] as [NomeComida, string][]).map(([id, cor], i) => (
            <div key={id} style={{ background: cor }} className={`grid aspect-[9/16] max-h-full min-w-0 max-w-48 flex-1 place-items-center rounded-[14px] ${i === 1 ? "lg:-translate-y-6" : "lg:translate-y-4"}`}><Comida nome={id} className="w-[92%]" /></div>
          ))}
        </div>
      </Carta>
    </ul>
  );
}

function Carta({ i, className, titulo, texto, children }: { i: number; className: string; titulo: string; texto: string; children: ReactNode }) {
  return (
    <li style={{ top: `calc(5.5rem + ${i * 1.25}rem)` }} className={`painel sticky grid h-[580px] max-h-[calc(100svh-9rem)] grid-rows-[auto_1fr] gap-4 p-6 sm:p-10 lg:grid-cols-2 lg:grid-rows-1 lg:p-14 ${className}`}>
      <div>
        <h3 className="text-[clamp(1.75rem,3vw,3rem)] leading-tight tracking-[-0.02em]">{titulo}</h3>
        <p className="mt-3 max-w-sm text-lg leading-snug opacity-75">{texto}</p>
      </div>
      <div className="grid min-h-0 min-w-0 grid-cols-1 place-items-center">{children}</div>
    </li>
  );
}

const VISTOS: [NomeComida, string, number][] = [["pizza", "Pizza", 48], ["burger", "X-Burguer", 84], ["batata", "Batata", 61], ["donut", "Donut", 37], ["refri", "Refri", 22]];

/** Pratos mais vistos: cada comida sobe em cima da sua barra. */
function Podio() {
  const reduzir = useReduzir();
  const t = (i: number) => ({ duration: reduzir ? 0 : 0.9, ease: EASE, delay: reduzir ? 0 : i * 0.08 });
  return (
    <Revelar className="painel relative bg-[linear-gradient(115deg,#ffe9a8,#ffd2b0_50%,#ffc4d6)] px-4 pt-8 sm:px-10 lg:px-16 lg:pt-14">
      <p className="text-xl lg:text-2xl">Pratos mais vistos hoje</p>
      <p className="mt-1 text-[#5a4a3a]">Números de exemplo</p>
      <motion.ul initial="fora" whileInView="dentro" viewport={{ once: true, amount: 0.4 }} className="mt-4 flex h-[430px] items-end gap-2 sm:gap-4 lg:h-[520px] lg:gap-6">
        {VISTOS.map(([id, nome, n], i) => (
          <li key={id} className={`relative h-full flex-1 ${i > 2 ? "max-sm:hidden" : ""}`}>
            <motion.div style={{ height: `${n * 0.78}%` }} variants={{ fora: { transform: "translateY(100%)" }, dentro: { transform: "translateY(0%)" } }} transition={t(i)} className="absolute inset-x-0 bottom-0 rounded-t-[14px] bg-white px-1 py-3 text-center lg:p-5">
              <Comida nome={id} className="absolute bottom-full left-1/2 -mb-4 w-[min(128%,200px)] max-w-none -translate-x-1/2 lg:-mb-6" />
              <p className="pt-3 text-3xl tabular-nums tracking-tight lg:text-5xl">{n}</p>
              <p className="mt-1 text-[15px] text-suave lg:text-lg">{nome}</p>
            </motion.div>
          </li>
        ))}
      </motion.ul>
    </Revelar>
  );
}

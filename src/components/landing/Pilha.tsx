"use client";

/**
 * "Como funciona": cartões que grudam no topo e se empilham conforme a pessoa rola
 * (padrão "stacked cards" dos exemplos de scroll do Motion). Os de baixo diminuem um
 * pouco e escurecem quando o próximo chega por cima. Só transform e opacity.
 */
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Check, FileText, Palette, QrCode } from "lucide-react";
import { useRef, type ReactNode } from "react";

const TOMATE = "#D9342B";

type Passo = { n: string; titulo: string; texto: string; fundo: string; tinta: string; visual: ReactNode };

const PASSOS: Passo[] = [
  {
    n: "01",
    titulo: "Mande o cardápio que você já tem",
    texto: "PDF, planilha, Word ou o texto do WhatsApp. Sem digitar tudo de novo.",
    fundo: "#ffffff",
    tinta: "#1c1a16",
    visual: (
      <div className="traco sombra-sm w-full max-w-xs -rotate-2 rounded-3xl bg-white p-5">
        <div className="flex items-center gap-3">
          <span className="traco grid size-12 place-items-center rounded-2xl" style={{ background: TOMATE }}><FileText className="size-6 text-white" /></span>
          <div><p className="font-bold">cardapio-brasa.pdf</p><p className="text-sm text-suave">2 páginas</p></div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#f1ece4]"><div className="h-full w-3/4 rounded-full" style={{ background: TOMATE }} /></div>
        <p className="mt-2 text-sm font-semibold">Lendo os pratos…</p>
      </div>
    ),
  },
  {
    n: "02",
    titulo: "Confira o que o sistema leu",
    texto: "Categorias, pratos, preços e tamanhos já separados. Você só corrige o que precisar.",
    fundo: TOMATE,
    tinta: "#ffffff",
    visual: (
      <div className="traco sombra-sm w-full max-w-xs rotate-2 rounded-3xl bg-white p-5 text-tinta">
        {[["Clássico na Brasa", "32,90"], ["Bacon Duplo", "42,90"], ["Calabresa", "P · M · G"], ["Coca-Cola 2L", "14,00"]].map(([n, p]) => (
          <p key={n} className="flex items-center gap-2 border-b-2 border-dotted border-tinta/15 py-2 text-sm font-semibold last:border-0">
            <Check className="size-4 shrink-0 text-green-600" /> {n} <span className="ml-auto tabular-nums">{p}</span>
          </p>
        ))}
      </div>
    ),
  },
  {
    n: "03",
    titulo: "Deixe com a cara do restaurante",
    texto: "Tema Gourmet ou Delivery, suas cores, sua fonte, logo e capa.",
    fundo: "#FBDAD6",
    tinta: "#1c1a16",
    visual: (
      <div className="traco sombra-sm w-full max-w-xs -rotate-1 overflow-hidden rounded-3xl bg-white">
        <div className="h-20" style={{ background: "#1c1a16" }} />
        <div className="p-5">
          <p className="font-display text-2xl">Brasa &amp; Pão</p>
          <div className="mt-3 flex gap-2">
            {[TOMATE, "#1F7A4D", "#F2B705", "#1c1a16"].map((c) => <span key={c} className="traco size-8 rounded-full" style={{ background: c }} />)}
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm text-suave"><Palette className="size-4" /> Tema Gourmet</p>
        </div>
      </div>
    ),
  },
  {
    n: "04",
    titulo: "Publique e coloque na mesa",
    texto: "Link para o Instagram e o WhatsApp, e o QR code pronto para imprimir.",
    fundo: "#1c1a16",
    tinta: "#f4efe6",
    visual: (
      <div className="traco sombra-sm grid w-full max-w-[220px] rotate-2 place-items-center rounded-3xl bg-white p-6 text-tinta">
        <QrCode className="size-28" strokeWidth={1.5} />
        <p className="mt-2 text-sm font-bold">…/brasa-e-pao</p>
      </div>
    ),
  },
];

export function ComoFunciona() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 lg:py-32">
      <p className="text-sm font-bold uppercase tracking-widest" style={{ color: TOMATE }}>Como funciona</p>
      <h2 className="font-display mt-3 max-w-3xl text-5xl font-extrabold leading-[0.95] sm:text-6xl">Do PDF ao QR code em quatro passos.</h2>
      <div ref={ref} className="relative mt-12">
        {PASSOS.map((p, i) => (
          <Cartao key={p.n} passo={p} i={i} total={PASSOS.length} progresso={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}

function Cartao({ passo, i, total, progresso }: { passo: Passo; i: number; total: number; progresso: MotionValue<number> }) {
  const reduzir = useReducedMotion();
  const inicio = i / total;
  const alvo = 1 - (total - 1 - i) * 0.05;
  const escala = useTransform(progresso, [inicio, 1], [1, reduzir ? 1 : alvo]);
  const sombra = useTransform(progresso, [inicio, 1], [0, reduzir ? 0 : (total - 1 - i) * 0.12]);
  const transform = useTransform(escala, (s) => `scale(${s})`);
  return (
    <div className="sticky h-[62vh] min-h-[420px] md:h-[78vh] md:min-h-[480px]" style={{ top: `calc(90px + ${i * 22}px)` }}>
      <motion.article
        className="traco sombra relative grid origin-top items-center gap-8 min-h-[360px] overflow-hidden rounded-[36px] p-8 sm:p-12 md:h-[min(70vh,560px)] md:grid-cols-[1.1fr_1fr]"
        style={{ transform, background: passo.fundo, color: passo.tinta }}
      >
        <div>
          <p className="font-display text-7xl leading-none opacity-30 sm:text-8xl">{passo.n}</p>
          <h3 className="font-display mt-4 text-3xl font-extrabold leading-[1] sm:text-5xl">{passo.titulo}</h3>
          <p className="mt-4 max-w-md text-lg opacity-80">{passo.texto}</p>
        </div>
        <div className="hidden justify-center md:flex">{passo.visual}</div>
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: sombra }} />
      </motion.article>
    </div>
  );
}

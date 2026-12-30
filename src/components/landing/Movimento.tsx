"use client";

/**
 * Animações de scroll da landing, feitas com Motion (motion.dev).
 * Regras: só transform e opacity; curva ease-out forte; quem pede
 * "reduzir movimento" no sistema vê só o fade, sem nada se mexendo.
 */
import { animate, motion, useMotionValue, useScroll, useTransform } from "motion/react";
import { useRef, useSyncExternalStore, type ReactNode } from "react";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const CONSULTA = "(prefers-reduced-motion: reduce)";
const ouvir = (avisar: () => void) => {
  const m = window.matchMedia(CONSULTA);
  m.addEventListener("change", avisar);
  return () => m.removeEventListener("change", avisar);
};
/** A pessoa pediu menos movimento? Começa igual ao servidor (false), para o HTML dos dois bater. */
export const useReduzir = () => useSyncExternalStore(ouvir, () => window.matchMedia(CONSULTA).matches, () => false);
/** Com menos movimento, só a opacidade anima: a posição vai direto para o lugar. */
const transicao = (reduzir: boolean, duration: number, delay: number) =>
  reduzir ? { opacity: { duration: 0.3 }, transform: { duration: 0 } } : { duration, ease: EASE_OUT, delay };

type Offset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

/**
 * Entradas ao rolar, no estilo do AnimateOnScroll do PrimeVue (fadein, zoomin, flipup,
 * slideinleft, slideinright), feitas com Motion. Animam uma vez só.
 */
export type Efeito = "subir" | "zoom" | "virar" | "esquerda" | "direita";
const ENTRADA: Record<Efeito, string> = {
  subir: "translateY(32px)",
  zoom: "scale(0.9)",
  virar: "perspective(900px) rotateX(-28deg) translateY(24px)",
  esquerda: "translateX(-56px)",
  direita: "translateX(56px)",
};
const FINAL: Record<Efeito, string> = {
  subir: "translateY(0px)",
  zoom: "scale(1)",
  virar: "perspective(900px) rotateX(0deg) translateY(0px)",
  esquerda: "translateX(0px)",
  direita: "translateX(0px)",
};

export function Revelar({
  children,
  className,
  atraso = 0,
  como = "div",
  efeito = "subir",
}: {
  children: ReactNode;
  className?: string;
  atraso?: number;
  como?: "div" | "li";
  efeito?: Efeito;
}) {
  const reduzir = useReduzir();
  const props = {
    className,
    style: efeito === "virar" ? { transformOrigin: "50% 100%" } : undefined,
    initial: { opacity: 0, transform: ENTRADA[efeito] },
    whileInView: { opacity: 1, transform: FINAL[efeito] },
    viewport: { once: true, margin: "0px 0px -80px 0px" },
    transition: transicao(reduzir, 0.7, atraso),
  };
  return como === "li" ? <motion.li {...props}>{children}</motion.li> : <motion.div {...props}>{children}</motion.div>;
}

/** Título de seção que sobe palavra por palavra quando entra na tela. */
export function Titulo({ texto, className }: { texto: string; className?: string }) {
  const reduzir = useReduzir();
  const palavras = texto.split(" ");
  return (
    <motion.h2 className={className} aria-label={texto} initial="fora" whileInView="dentro" viewport={{ once: true, margin: "0px 0px -80px 0px" }}>
      {palavras.map((p, i) => (
        <span key={i} aria-hidden>
          {/* a margem negativa compensa o respiro que evita cortar acento e perna de letra */}
          <span className="-my-[0.15em] inline-block overflow-hidden py-[0.15em] align-bottom">
            <motion.span
              className="inline-block"
              variants={{ fora: { opacity: 0, transform: "translateY(105%)" }, dentro: { opacity: 1, transform: "translateY(0%)" } }}
              transition={transicao(reduzir, 0.7, i * 0.05)}
            >
              {p}
            </motion.span>
          </span>{" "}
        </span>
      ))}
    </motion.h2>
  );
}

/** Barra com número: enche e conta quando aparece na tela. */
export function BarraContada({ nome, valor, max, atraso = 0 }: { nome: string; valor: number; max: number; atraso?: number }) {
  const reduzir = useReduzir();
  const n = useMotionValue(0);
  const texto = useTransform(n, (v) => String(Math.round(v)));
  const transform = useTransform(n, (v) => `scaleX(${v / max})`);
  return (
    <motion.li viewport={{ once: true, amount: 1 }} onViewportEnter={() => { if (reduzir) n.set(valor); else animate(n, valor, { duration: 1.1, ease: EASE_OUT, delay: atraso }); }}>
      <p className="flex justify-between font-semibold"><span>{nome}</span><motion.span className="tabular-nums">{texto}</motion.span></p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-linha"><motion.div className="h-full origin-left rounded-full bg-pimenta" style={{ transform }} /></div>
    </motion.li>
  );
}

/**
 * Mexe o conteúdo conforme o scroll passa por ele (parallax, zoom, giro).
 * Cada par é [valor no começo, valor no fim] do trecho de scroll.
 */
export function Mover({
  children,
  className,
  y,
  rotate,
  scale,
  offset = ["start end", "end start"],
}: {
  children: ReactNode;
  className?: string;
  y?: [number, number];
  rotate?: [number, number];
  scale?: [number, number];
  offset?: Offset;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduzir = useReduzir();
  const { scrollYProgress } = useScroll({ target: ref, offset });
  const transform = useTransform(scrollYProgress, (avanco) => {
    const p = reduzir ? 0.5 : avanco; // parado no meio do caminho
    const t = (par?: [number, number]) => (par ? par[0] + (par[1] - par[0]) * p : undefined);
    const partes: string[] = [];
    if (y) partes.push(`translateY(${t(y)!.toFixed(1)}px)`);
    if (rotate) partes.push(`rotate(${t(rotate)!.toFixed(2)}deg)`);
    if (scale) partes.push(`scale(${t(scale)!.toFixed(3)})`);
    return partes.join(" ") || "none";
  });
  return (
    <motion.div ref={ref} className={className} style={{ transform }}>
      {children}
    </motion.div>
  );
}

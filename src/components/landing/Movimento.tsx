"use client";

/**
 * Animações de scroll da landing, feitas com Motion (motion.dev).
 * Regras: só transform e opacity; curva ease-out forte; quem pede
 * "reduzir movimento" no sistema vê só o fade, sem nada se mexendo.
 */
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "motion/react";
import { useRef, type ReactNode } from "react";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
type Offset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

/** Barra fina no topo que enche conforme a página desce. */
export function BarraProgresso() {
  const { scrollYProgress } = useScroll();
  const suave = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const transform = useTransform(suave, (v) => `scaleX(${v})`);
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-[#FF5B35]"
      style={{ transform }}
    />
  );
}

/** Aparece subindo quando entra na tela (uma vez só). */
export function Revelar({
  children,
  className,
  atraso = 0,
  como = "div",
}: {
  children: ReactNode;
  className?: string;
  atraso?: number;
  como?: "div" | "li";
}) {
  const reduzir = useReducedMotion();
  const props = {
    className,
    initial: { opacity: 0, transform: reduzir ? "none" : "translateY(32px)" },
    whileInView: { opacity: 1, transform: "translateY(0px)" },
    viewport: { once: true, margin: "0px 0px -80px 0px" },
    transition: { duration: reduzir ? 0.3 : 0.7, ease: EASE_OUT, delay: atraso },
  };
  return como === "li" ? <motion.li {...props}>{children}</motion.li> : <motion.div {...props}>{children}</motion.div>;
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
  const reduzir = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset });
  const transform = useTransform(scrollYProgress, (p) => {
    const t = (par?: [number, number]) => (par ? par[0] + (par[1] - par[0]) * p : undefined);
    const partes: string[] = [];
    if (y) partes.push(`translateY(${t(y)!.toFixed(1)}px)`);
    if (rotate) partes.push(`rotate(${t(rotate)!.toFixed(2)}deg)`);
    if (scale) partes.push(`scale(${t(scale)!.toFixed(3)})`);
    return partes.join(" ") || "none";
  });
  return (
    <motion.div ref={ref} className={className} style={reduzir ? undefined : { transform, willChange: "transform" }}>
      {children}
    </motion.div>
  );
}

/**
 * Faixa de texto que corre sozinha e acelera com a velocidade do scroll.
 * Rolar para cima inverte o sentido.
 */
export function FaixaVelocidade({ itens, className }: { itens: string[]; className?: string }) {
  const reduzir = useReducedMotion();
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocidade = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const fator = useTransform(velocidade, [0, 1000], [0, 5], { clamp: false });
  const sentido = useRef(-1);
  const transform = useTransform(base, (v) => `translateX(${wrap(-50, 0, v)}%)`);

  useAnimationFrame((_, delta) => {
    if (reduzir) return;
    const f = fator.get();
    if (f < 0) sentido.current = 1;
    else if (f > 0) sentido.current = -1;
    // 1,2% da faixa por segundo parada; o scroll soma velocidade
    const passo = sentido.current * 1.2 * (delta / 1000) * (1 + Math.abs(f));
    base.set(base.get() + passo);
  });

  const lista = [...itens, ...itens, ...itens, ...itens];
  return (
    <motion.div className={`flex w-max gap-10 whitespace-nowrap ${className ?? ""}`} style={{ transform }}>
      {lista.map((t, i) => (
        <span key={i} aria-hidden={i >= itens.length} className="font-display flex items-center gap-10 text-3xl font-extrabold uppercase sm:text-4xl">
          {t} <span aria-hidden>✺</span>
        </span>
      ))}
    </motion.div>
  );
}

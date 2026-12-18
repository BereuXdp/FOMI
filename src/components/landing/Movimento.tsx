"use client";

/**
 * Animações de scroll da landing, feitas com Motion (motion.dev).
 * Regras: só transform e opacity; curva ease-out forte; quem pede
 * "reduzir movimento" no sistema vê só o fade, sem nada se mexendo.
 */
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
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
      className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-[#D9342B]"
      style={{ transform }}
    />
  );
}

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
  const reduzir = useReducedMotion();
  const props = {
    className,
    style: efeito === "virar" ? { transformOrigin: "50% 100%" } : undefined,
    initial: { opacity: 0, transform: reduzir ? "none" : ENTRADA[efeito] },
    whileInView: { opacity: 1, transform: reduzir ? "none" : FINAL[efeito] },
    viewport: { once: true, margin: "0px 0px -80px 0px" },
    transition: { duration: reduzir ? 0.3 : 0.7, ease: EASE_OUT, delay: atraso },
  };
  return como === "li" ? <motion.li {...props}>{children}</motion.li> : <motion.div {...props}>{children}</motion.div>;
}

/** Título que aparece palavra por palavra quando entra na tela. */
export function TituloPalavras({ texto, className, como = "h2" }: { texto: string; className?: string; como?: "h1" | "h2" }) {
  const reduzir = useReducedMotion();
  const Tag = como === "h1" ? motion.h1 : motion.h2;
  const palavras = texto.split(" ");
  return (
    <Tag className={className} initial="fora" whileInView="dentro" viewport={{ once: true, margin: "0px 0px -80px 0px" }} aria-label={texto}>
      {palavras.map((p, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            variants={{
              fora: { opacity: 0, transform: reduzir ? "none" : "translateY(100%)" },
              dentro: { opacity: 1, transform: "translateY(0%)" },
            }}
            transition={{ duration: reduzir ? 0.3 : 0.6, ease: EASE_OUT, delay: i * 0.05 }}
          >
            {p}
          </motion.span>
          {i < palavras.length - 1 && "\u00a0"}
        </span>
      ))}
    </Tag>
  );
}

/**
 * Cartão que inclina em 3D seguindo o mouse (só em computador com mouse; no celular e com
 * "reduzir movimento" fica parado). Mola para seguir e voltar sem tranco.
 */
export function Inclinar({ children, className, forca = 8 }: { children: ReactNode; className?: string; forca?: number }) {
  const reduzir = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mola = { stiffness: 220, damping: 22, mass: 0.6 };
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [forca, -forca]), mola);
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-forca, forca]), mola);
  const transform = useTransform([rx, ry], ([a, b]) => `perspective(1000px) rotateX(${a}deg) rotateY(${b}deg)`);
  function mover(e: React.PointerEvent) {
    if (reduzir || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }
  function sair() { x.set(0); y.set(0); }
  return (
    <motion.div ref={ref} className={className} style={{ transform }} onPointerMove={mover} onPointerLeave={sair}>
      {children}
    </motion.div>
  );
}

/** Número que conta até o valor quando aparece na tela. */
export function Contador({ ate, className }: { ate: number; className?: string }) {
  const reduzir = useReducedMotion();
  const valor = useMotionValue(reduzir ? ate : 0);
  const texto = useTransform(valor, (v) => Math.round(v).toLocaleString("pt-BR"));
  return (
    <motion.span
      className={className}
      onViewportEnter={() => { if (!reduzir) animate(valor, ate, { duration: 1.4, ease: EASE_OUT }); }}
      viewport={{ once: true }}
    >
      {texto}
    </motion.span>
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
 * Faixa de texto que corre sozinha, sempre na mesma velocidade.
 * Rolar para cima inverte o sentido.
 */
export function FaixaVelocidade({ itens, className }: { itens: string[]; className?: string }) {
  const reduzir = useReducedMotion();
  const base = useMotionValue(0);
  const transform = useTransform(base, (v) => `translateX(${wrap(-50, 0, v)}%)`);

  useAnimationFrame((_, delta) => {
    if (reduzir) return;
    // velocidade constante: 1,2% da faixa por segundo, sem acelerar com o scroll
    base.set(base.get() - 1.2 * (delta / 1000));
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

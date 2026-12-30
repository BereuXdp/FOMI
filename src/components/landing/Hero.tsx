"use client";

/**
 * Abertura: comidas em 3D flutuando. Ao rolar, um celular sobe e cada comida cai no seu lugar,
 * virando um prato do cardápio. Só transform e opacity.
 * Com "reduzir movimento" a cena fica parada no começo e a seção tem a altura da tela.
 */
import Link from "next/link";
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { useReduzir } from "./Movimento";
import { Comida, type NomeComida } from "./Pecas";

/** Na ordem dos lugares do celular (duas colunas, três linhas). Onde cada uma flutua está em globals.css (.voa-*). */
const PRATOS: { id: NomeComida; nome: string; preco: string; giro: number }[] = [
  { id: "burger", nome: "Hambúrguer", preco: "32,90", giro: -6 },
  { id: "batata", nome: "Batata frita", preco: "22,90", giro: -18 },
  { id: "pizza", nome: "Pizza", preco: "14,00", giro: 24 },
  { id: "donut", nome: "Donut", preco: "12,00", giro: 16 },
  { id: "sushi", nome: "Niguiri", preco: "18,00", giro: -10 },
  { id: "refri", nome: "Refrigerante", preco: "9,00", giro: 14 },
];
const lugar = (i: number) => ({ x: i % 2 ? 75 : -75, y: -165 + Math.floor(i / 2) * 178 });
const entre = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const suave = (t: number) => t * t * (3 - 2 * t);

export function Hero({ exemplo }: { exemplo: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduzir = useReduzir();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const mola = useSpring(scrollYProgress, { stiffness: 260, damping: 42, restDelta: 0.0005 });
  const p = useTransform(mola, (v) => (reduzir ? 0 : v));

  const texto = useTransform(p, [0, 0.24], ["translateY(0px)", "translateY(-90px)"]);
  const textoVer = useTransform(p, [0.05, 0.2], [1, 0]);
  const cliques = useTransform(p, (v) => (v > 0.16 ? "none" : "auto"));
  const fone = useTransform(p, (v) => `translateY(${(110 * (1 - suave(entre(v, 0.12, 0.45)))).toFixed(2)}svh)`);
  const frase = useTransform(p, [0.7, 0.82], [0, 1]);
  const fraseSobe = useTransform(p, [0.7, 0.84], ["translateY(40px)", "translateY(0px)"]);

  return (
    <section ref={ref} className="relative h-[320svh] motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] min-h-[620px] overflow-hidden">
        <motion.div style={{ transform: texto, opacity: textoVer, pointerEvents: cliques }} className="lateral absolute inset-x-0 bottom-[6svh] z-20 grid items-end gap-6 lg:grid-cols-[1fr_auto] lg:gap-16">
          <h1 aria-label="O cardápio que dá fome" className="titulo-gigante text-[clamp(3rem,7.2vw,7.5rem)]">
            {["O cardápio", "que dá fome"].map((l, i) => (
              <span key={l} aria-hidden className="-my-[0.16em] block overflow-hidden py-[0.16em]"><span className="entra-linha block" style={{ animationDelay: `${80 + i * 90}ms` }}>{l}</span></span>
            ))}
          </h1>
          <div className="entra max-w-sm lg:pb-3" style={{ animationDelay: "320ms" }}>
            <p className="text-lg leading-snug lg:text-xl">Mande o cardápio que você já tem e publique com link e QR code. Grátis, sem cartão.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/entrar?modo=criar" className="botao-fomi botao-primario">Criar cardápio grátis</Link>
              <Link href={exemplo} className="botao-fomi botao-contorno">Ver exemplo</Link>
            </div>
          </div>
        </motion.div>

        <motion.p style={{ opacity: frase, transform: fraseSobe }} className="titulo-gigante lateral absolute inset-x-0 top-[5.25rem] z-10 text-center text-[clamp(1.75rem,3vw,3.75rem)] lg:top-1/2 lg:-mt-[1.1em] lg:text-left">
          Do balcão para a<br />mão do cliente
        </motion.p>

        <div aria-hidden className="palco-hero pointer-events-none absolute left-1/2 top-[calc(50%+1.5rem)]">
          <motion.div style={{ transform: fone }} className="absolute">
            <div className="absolute -ml-[160px] -mt-[325px] h-[650px] w-[320px] origin-center rounded-[46px] bg-[#111] p-2.5 [transform:scale(var(--e))]">
              <div className="h-full overflow-hidden rounded-[37px] bg-white px-[5px]">
                <div className="flex h-[88px] items-end justify-between px-3 pb-4"><span className="text-2xl">Brasa &amp; Pão</span><span className="text-[#5f5e5e]">Aberto</span></div>
                <ul className="grid grid-cols-2 gap-2.5">
                  {PRATOS.map((c, i) => <Ficha key={c.id} p={p} i={i} nome={c.nome} preco={c.preco} />)}
                </ul>
              </div>
            </div>
          </motion.div>
          {PRATOS.map((c, i) => <Voadora key={c.id} p={p} i={i} id={c.id} giro={c.giro} />)}
        </div>
      </div>
    </section>
  );
}

const inicio = (i: number) => 0.18 + i * 0.045;

function Voadora({ p, i, id, giro }: { p: MotionValue<number>; i: number; id: NomeComida; giro: number }) {
  const { x, y } = lugar(i);
  const transform = useTransform(p, (v) => {
    const t = suave(entre(v, inicio(i), inicio(i) + 0.3));
    const k = (1 - t).toFixed(4), n = t.toFixed(4);
    return `translate(calc(var(--x) * ${k} + ${x}px * var(--e) * ${n}), calc(var(--y) * ${k} + ${y}px * var(--e) * ${n})) rotate(${(giro * (1 - t)).toFixed(2)}deg) scale(calc(var(--s) * ${k} + 0.38 * var(--e) * ${n}))`;
  });
  return (
    <motion.div style={{ transform }} className={`voa-${i} absolute -ml-[150px] -mt-[150px] size-[300px]`}>
      <div className="entra-foto" style={{ animationDelay: `${i * 70}ms` }}><Comida nome={id} className="boia size-full" /></div>
    </motion.div>
  );
}

function Ficha({ p, i, nome, preco }: { p: MotionValue<number>; i: number; nome: string; preco: string }) {
  const opacity = useTransform(p, [inicio(i) + 0.22, inicio(i) + 0.3], [0, 1]);
  return (
    <li className="flex h-[168px] flex-col justify-end rounded-lg bg-[#f1f1f1] p-2.5 leading-tight">
      <motion.p style={{ opacity }} className="text-[15px]">{nome}<span className="mt-0.5 block text-[#5f5e5e]">R$ {preco}</span></motion.p>
    </li>
  );
}

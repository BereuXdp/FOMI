"use client";

import {
  Award, Baby, Bean, Beef, Clock, Egg, Fish, Flame, Heart, Leaf, Milk, MilkOff, Nut, Percent, Salad, Shell, Snowflake, Sparkles, Sprout, Star, Tag, Wheat, WheatOff, Wine, Zap,
} from "lucide-react";
import { ROTULO_TAG } from "./formato";
import { useLoja } from "./store";
import type { Etiqueta, Loja } from "./tipos";

/** Ícones que a loja pode escolher para uma etiqueta (o nome fica guardado, não o componente). */
export const ICONES = {
  Wheat, WheatOff, Milk, MilkOff, Egg, Nut, Shell, Fish, Bean, Leaf, Sprout, Flame, Star, Sparkles,
  Snowflake, Baby, Wine, Heart, Clock, Percent, Award, Beef, Salad, Zap, Tag,
} as const;
export type NomeIcone = keyof typeof ICONES;

const ICONE_PADRAO: Record<string, NomeIcone> = {
  mais_pedido: "Star", novo: "Sparkles", vegetariano: "Leaf", vegano: "Sprout", picante: "Flame",
  sem_lactose: "MilkOff", sem_gluten: "WheatOff", contem_gluten: "Wheat", contem_lactose: "Milk",
  contem_ovo: "Egg", contem_castanhas: "Nut", frutos_do_mar: "Shell", contem_soja: "Bean",
};

/** As que toda loja já tem (o assistente do cardápio entende essas). */
export const ETIQUETAS_PADRAO: Etiqueta[] = Object.entries(ROTULO_TAG).map(([id, nome]) => ({ id, nome, icone: ICONE_PADRAO[id] ?? "Tag" }));

export const etiquetasDa = (loja: Loja) => [...ETIQUETAS_PADRAO, ...(loja.etiquetas ?? [])];

export function Icone({ nome, className = "size-3.5" }: { nome: string; className?: string }) {
  const I = ICONES[nome as NomeIcone] ?? Tag;
  return <I className={`shrink-0 ${className}`} aria-hidden />;
}

/** Ícone + nome da etiqueta, para pôr dentro do "chip" de cada tela. Etiqueta apagada não aparece. */
export function NomeEtiqueta({ id }: { id: string }) {
  const e = useLoja((s) => etiquetasDa(s.loja).find((x) => x.id === id));
  if (!e) return null;
  return <span className="inline-flex items-center gap-1"><Icone nome={e.icone} /> {e.nome}</span>;
}

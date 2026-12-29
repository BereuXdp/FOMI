"use client";

import { useEffect } from "react";
import type { FonteLoja } from "./tipos";

/** Fontes prontas para o nome e os títulos da loja (arquivos em public/fontes, sem depender do Google). */
export const FONTES_GOOGLE = [
  "Playfair Display", "Cormorant Garamond", "Bodoni Moda", "Cinzel", "DM Serif Display", "Libre Baskerville",
  "Lora", "Abril Fatface", "Josefin Sans", "Montserrat", "Oswald", "Great Vibes",
];

/** Nome da família para o CSS (a fonte enviada pelo dono ganha um nome fixo). */
export const familiaFonte = (f: FonteLoja) => (f.url ? "FonteDaLoja" : f.nome);

// estas só têm o peso normal; as outras são variáveis (vários pesos num arquivo)
const SO_NORMAL = ["DM Serif Display", "Abril Fatface", "Great Vibes"];

/** @font-face de uma fonte pronta, servida pelo próprio site. */
export const arquivoFonte = (nome: string) => `/fontes/${nome.toLowerCase().replace(/ /g, "-")}.woff2`;
export const faceFonte = (nome: string) =>
  `@font-face{font-family:"${nome}";src:url("${arquivoFonte(nome)}") format("woff2");font-weight:${SO_NORMAL.includes(nome) ? 400 : "100 900"};font-display:swap}`;

/** Carrega no navegador a fonte escolhida: uma das prontas ou o arquivo que o dono enviou. */
export function useFonteLoja(f?: FonteLoja) {
  const chave = f ? f.url ?? f.nome : "";
  useEffect(() => {
    if (!f) return;
    const el = document.createElement("style");
    el.textContent = f.url ? `@font-face{font-family:"FonteDaLoja";src:url("${f.url}");font-display:swap}` : faceFonte(f.nome);
    document.head.appendChild(el);
    return () => el.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
}

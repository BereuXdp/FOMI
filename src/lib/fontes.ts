"use client";

import { useEffect } from "react";
import type { FonteLoja } from "./tipos";

/** Fontes prontas do Google Fonts para o nome e os títulos da loja. */
export const FONTES_GOOGLE = [
  "Playfair Display", "Cormorant Garamond", "Bodoni Moda", "Cinzel", "DM Serif Display", "Libre Baskerville",
  "Lora", "Abril Fatface", "Josefin Sans", "Montserrat", "Oswald", "Great Vibes",
];

/** Nome da família para o CSS (a fonte enviada pelo dono ganha um nome fixo). */
export const familiaFonte = (f: FonteLoja) => (f.url ? "FonteDaLoja" : f.nome);

/** Carrega no navegador a fonte escolhida: do Google Fonts ou o arquivo que o dono enviou. */
export function useFonteLoja(f?: FonteLoja) {
  const chave = f ? f.url ?? f.nome : "";
  useEffect(() => {
    if (!f) return;
    const el = f.url ? document.createElement("style") : document.createElement("link");
    if (f.url) el.textContent = `@font-face{font-family:"FonteDaLoja";src:url("${f.url}");font-display:swap}`;
    else Object.assign(el, { rel: "stylesheet", href: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.nome)}:ital,wght@0,300;0,400;0,700;1,400&display=swap` });
    document.head.appendChild(el);
    return () => el.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
}

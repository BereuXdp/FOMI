"use client";

import { useState } from "react";
import { modoTeste } from "./store";

/** Lê uma imagem do computador e devolve reduzida (JPEG), para a foto não pesar no celular do cliente. */
function reduzir(arquivo: File, largura: number, tipo: "image/jpeg" | "image/png"): Promise<Blob> {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, largura / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * escala);
      c.height = Math.round(img.height * escala);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => (b ? ok(b) : falha(new Error("Não consegui ler a imagem."))), tipo, 0.82);
    };
    img.onerror = () => falha(new Error("Esse arquivo não é uma imagem que o navegador consiga abrir."));
    img.src = URL.createObjectURL(arquivo);
  });
}

/** Reduz, envia para o servidor e devolve o endereço da imagem guardada. */
export const MAX_ORIGINAL_MB = 15;

/** `transparente`: logo em PNG/WebP continua PNG, para o fundo transparente não virar preto. */
export async function enviarImagem(arquivo: File, largura = 900, transparente = false, rota = "/api/painel/imagens"): Promise<string> {
  if (arquivo.size > MAX_ORIGINAL_MB * 1024 * 1024) throw new Error(`A imagem tem mais de ${MAX_ORIGINAL_MB} MB. Use uma menor.`);
  const tipo = transparente && /png|webp|svg/.test(arquivo.type) ? "image/png" : "image/jpeg";
  const corpo = await reduzir(arquivo, largura, tipo);
  // conta de teste: a foto fica só neste navegador
  if (modoTeste() && rota.startsWith("/api/painel")) return URL.createObjectURL(corpo);
  const r = await fetch(rota, { method: "POST", headers: { "Content-Type": tipo }, body: corpo });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.erro ?? `Erro ${r.status} ao enviar a imagem.`);
  return d.url;
}

/** Estado do envio para a tela: mostra "enviando" e o erro, se houver. */
export function useEnvioImagem(rota?: string) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const enviar = async (arquivo: File | undefined, largura: number, usar: (url: string) => void, transparente = false) => {
    if (!arquivo) return;
    setEnviando(true);
    setErro("");
    try {
      usar(await enviarImagem(arquivo, largura, transparente, rota));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para enviar a imagem.");
    } finally {
      setEnviando(false);
    }
  };
  return { enviando, erro, enviar };
}

const TIPOS_FONTE: Record<string, string> = { woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf" };

/** Envia o arquivo da fonte do restaurante e devolve o endereço dela. */
export async function enviarFonte(arquivo: File): Promise<string> {
  const tipo = TIPOS_FONTE[arquivo.name.split(".").pop()?.toLowerCase() ?? ""];
  if (!tipo) throw new Error("Envie a fonte em WOFF2, WOFF, TTF ou OTF.");
  if (arquivo.size > 3 * 1024 * 1024) throw new Error("A fonte precisa ter até 3 MB.");
  if (modoTeste()) return URL.createObjectURL(arquivo);
  const r = await fetch("/api/painel/imagens", { method: "POST", headers: { "Content-Type": tipo }, body: arquivo });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.erro ?? `Erro ${r.status} ao enviar a fonte.`);
  return d.url;
}

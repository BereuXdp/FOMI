"use client";

import { useState } from "react";
import { modoTeste } from "./store";

/** Lê uma imagem do computador e devolve reduzida (JPEG), para a foto não pesar no celular do cliente. */
function reduzir(arquivo: File, largura: number): Promise<Blob> {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, largura / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * escala);
      c.height = Math.round(img.height * escala);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => (b ? ok(b) : falha(new Error("Não consegui ler a imagem."))), "image/jpeg", 0.82);
    };
    img.onerror = () => falha(new Error("Esse arquivo não é uma imagem que o navegador consiga abrir."));
    img.src = URL.createObjectURL(arquivo);
  });
}

/** Reduz, envia para o servidor e devolve o endereço da imagem guardada. */
export async function enviarImagem(arquivo: File, largura = 900): Promise<string> {
  const corpo = await reduzir(arquivo, largura);
  // conta de teste: a foto fica só neste navegador
  if (modoTeste()) return URL.createObjectURL(corpo);
  const r = await fetch("/api/painel/imagens", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: corpo });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.erro ?? `Erro ${r.status} ao enviar a imagem.`);
  return d.url;
}

/** Estado do envio para a tela: mostra "enviando" e o erro, se houver. */
export function useEnvioImagem() {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const enviar = async (arquivo: File | undefined, largura: number, usar: (url: string) => void) => {
    if (!arquivo) return;
    setEnviando(true);
    setErro("");
    try {
      usar(await enviarImagem(arquivo, largura));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para enviar a imagem.");
    } finally {
      setEnviando(false);
    }
  };
  return { enviando, erro, enviar };
}

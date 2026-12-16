"use client";

import { useEffect, useState } from "react";

export class ErroApi extends Error {
  constructor(msg: string, public status: number) { super(msg); }
}

/** Chama a API do próprio sistema. Erro vira exceção com a mensagem que o servidor mandou. */
export async function api<T = unknown>(url: string, metodo = "GET", corpo?: unknown, extra?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method: metodo,
      headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      cache: "no-store",
      ...extra,
    });
  } catch {
    throw new ErroApi("Sem conexão. Confira a internet e tente de novo.", 0);
  }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new ErroApi(d?.erro ?? `Erro ${r.status}`, r.status);
  return d as T;
}

/** Busca e repete de tempos em tempos (telas que se atualizam sozinhas). */
export function useAoVivo<T>(url: string, ms: number) {
  const [estado, setEstado] = useState<{ dados?: T; erro?: ErroApi }>({});
  useEffect(() => {
    let vivo = true;
    const buscar = () =>
      api<T>(url).then(
        (dados) => vivo && setEstado({ dados }),
        // sem internet por um instante: continua mostrando o que já tinha
        (erro: ErroApi) => vivo && setEstado((s) => (erro.status === 0 && s.dados ? s : { erro })),
      );
    buscar();
    const t = setInterval(buscar, ms);
    return () => { vivo = false; clearInterval(t); };
  }, [url, ms]);
  return estado;
}

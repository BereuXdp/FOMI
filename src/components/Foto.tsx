"use client";

import { useState } from "react";

/** Foto do produto; se não tiver (ou não carregar), mostra o emoji num fundo colorido. */
export function Foto({ src, emoji, className = "", alt = "" }: { src?: string; emoji: string; className?: string; alt?: string }) {
  const [erro, setErro] = useState(false);
  if (!src || erro)
    return (
      <div className={`grid place-items-center bg-cor-suave ${className}`} aria-hidden>
        <span className="text-4xl">{emoji}</span>
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" onError={() => setErro(true)} className={`object-cover ${className}`} />;
}

"use client";

import { useEffect } from "react";
import { LinkCompleto } from "@/components/LinkCardapio";
import { marcarDivulgou } from "@/components/PrimeirosPassos";
import { useLoja } from "@/lib/store";

export default function PaginaLink() {
  const slug = useLoja((s) => s.loja.slug);
  useEffect(() => marcarDivulgou(slug), [slug]);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-extrabold">Link e QR code</h1>
        <p className="text-suave">É por aqui que o cliente chega no seu cardápio.</p>
      </header>
      <LinkCompleto />
    </div>
  );
}

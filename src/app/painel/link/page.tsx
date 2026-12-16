"use client";

import { LinkCompleto } from "@/components/LinkCardapio";

export default function PaginaLink() {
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

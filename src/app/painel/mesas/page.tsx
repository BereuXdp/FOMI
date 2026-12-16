"use client";

import { Printer } from "lucide-react";
import QR from "qrcode";
import { useEffect, useState } from "react";
import { SoPro } from "@/components/plano";
import { useLoja } from "@/lib/store";

export default function Pagina() {
  return <SoPro recurso="mesas"><Mesas /></SoPro>;
}

function Mesas() {
  const { loja, salvarLoja } = useLoja();
  const [qrs, setQrs] = useState<string[]>([]);
  const base = typeof window !== "undefined" ? `${location.origin}/loja/${loja.slug}` : "";

  useEffect(() => {
    const links = [base, ...Array.from({ length: loja.mesas }, (_, i) => `${base}?mesa=${i + 1}`)];
    Promise.all(links.map((l) => QR.toDataURL(l, { margin: 1, width: 400, color: { dark: "#1a1a1a" } }))).then(setQrs);
  }, [base, loja.mesas]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Mesas e QR codes</h1>
          <p className="text-suave">Imprima e cole na mesa. O pedido chega no painel dizendo a mesa.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            Mesas
            <input type="number" min={0} max={80} value={loja.mesas} onChange={(e) => salvarLoja({ mesas: Math.max(0, Math.min(80, Number(e.target.value))) })} className="w-20 rounded-xl border border-linha bg-white px-3 py-2" />
          </label>
          <button onClick={() => print()} className="flex items-center gap-2 rounded-full bg-tinta px-4 py-2 text-sm font-bold text-white"><Printer className="size-4" /> Imprimir</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3">
        {qrs.map((src, i) => (
          <div key={i} className="break-inside-avoid rounded-3xl bg-white p-4 text-center shadow-sm print:border print:shadow-none">
            <p className="text-xs font-semibold text-suave">{loja.nome}</p>
            <img src={src} alt="" className="mx-auto my-2 w-full max-w-44" />
            <p className="text-lg font-extrabold">{i === 0 ? "Delivery / balcão" : `Mesa ${i}`}</p>
            <p className="text-xs text-suave">Aponte a câmera e peça</p>
          </div>
        ))}
      </div>
    </div>
  );
}

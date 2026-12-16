"use client";

import { Check, Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { RECURSOS_PRO, type RecursoPro } from "@/lib/planos";
import { useLoja } from "@/lib/store";

/** Situação do plano da loja: Grátis ou Pro. */
export function usePlano() {
  const a = useLoja((s) => s.assinatura);
  return { pro: a.plano === "pro", assinatura: a };
}

/** O cardápio aceita pedidos? Só no Pro e com a opção ligada em Configurações. */
export function usePodePedir() {
  const pro = useLoja((s) => s.assinatura.plano === "pro");
  const ligado = useLoja((s) => s.loja.pedidosOnline !== false);
  return pro && ligado;
}

/** Para código fora de componentes (webhook, iFood). */
export function temPro() {
  const a = useLoja.getState().assinatura;
  return a.plano === "pro";
}

export function SeloPro({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#7048E8] to-[#E64980] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white ${className}`}>
      Pro
    </span>
  );
}

/** Mostra a página se a loja tem Pro; senão, a tela de assinar daquele recurso. */
export function SoPro({ recurso, children }: { recurso: RecursoPro; children: React.ReactNode }) {
  const { pro } = usePlano();
  if (pro) return <>{children}</>;
  return <Bloqueio recurso={recurso} />;
}

export function Bloqueio({ recurso }: { recurso: RecursoPro }) {
  const r = RECURSOS_PRO[recurso];
  const outros = (Object.keys(RECURSOS_PRO) as RecursoPro[]).filter((k) => k !== recurso);
  return (
    <div className="mx-auto max-w-xl py-10 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-gradient-to-br from-[#7048E8] to-[#E64980] text-white shadow-lg">
        <Lock className="size-7" />
      </span>
      <p className="mt-5"><SeloPro /></p>
      <h1 className="mt-2 text-3xl font-extrabold">{r.titulo}</h1>
      <p className="mx-auto mt-2 max-w-md text-suave">{r.texto}</p>
      <div className="mx-auto mt-6 max-w-sm rounded-3xl bg-white p-5 text-left shadow-sm">
        <p className="text-sm font-bold">O Pro também libera</p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {outros.map((k) => (
            <li key={k} className="flex items-center gap-2"><Check className="size-4 text-green-600" /> {RECURSOS_PRO[k].titulo}</li>
          ))}
          <li className="flex items-center gap-2"><Check className="size-4 text-green-600" /> Cardápio sem o selo do sistema</li>
        </ul>
      </div>
      <Link href="/painel/plano" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-tinta px-6 py-3.5 font-bold text-white">
        <Sparkles className="size-4" /> Conhecer o Pro
      </Link>
    </div>
  );
}

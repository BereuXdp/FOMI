"use client";

import { Check, Minus, Sparkles } from "lucide-react";
import { useState } from "react";
import { SeloPro, usePlano } from "@/components/plano";
import { useDialogo } from "@/components/ui";
import { brl } from "@/lib/formato";
import { COMPARATIVO, PRECO_PRO, type Ciclo } from "@/lib/planos";
import { useLoja } from "@/lib/store";

export default function PaginaPlano() {
  const { pro, assinatura } = usePlano();
  const mudar = useLoja((s) => s.mudarAssinatura);
  const [ciclo, setCiclo] = useState<Ciclo>(assinatura.ciclo);
  const [aviso, setAviso] = useState("");
  const { confirmar, dialogo } = useDialogo();
  const preco = PRECO_PRO[ciclo];
  const pago = assinatura.plano === "pro";

  const assinar = () => {
    mudar({ plano: "pro", ciclo, desde: Date.now() });
    setAviso("Pronto, você está no Pro. No sistema de verdade, aqui abre o pagamento por Pix ou cartão.");
  };
  const cancelar = async () => {
    if (!(await confirmar("Voltar para o Grátis?", "Dashboard completo, entregas com mapa e integrações ficam bloqueados. Seu cardápio e seus pedidos continuam.", "Voltar para o Grátis"))) return;
    mudar({ plano: "gratis", desde: undefined });
    setAviso("Você está no plano Grátis.");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {dialogo}
      <header>
        <h1 className="font-display text-3xl font-extrabold">Seu plano</h1>
        <p className="text-suave">
          {pago ? "Você assina o Pro." : "Você está no plano Grátis."}
        </p>
      </header>

      {aviso && <p className="rounded-2xl bg-green-50 p-4 text-sm font-semibold text-green-800">{aviso}</p>}

      <section className="grid gap-4 md:grid-cols-2">
        {/* Grátis */}
        <div className={`rounded-3xl bg-white p-6 shadow-sm ${!pro ? "ring-2 ring-tinta" : ""}`}>
          <p className="font-bold">Grátis</p>
          <p className="mt-2 text-4xl font-extrabold">R$ 0</p>
          <p className="text-sm text-suave">para sempre</p>
          <p className="mt-4 text-sm">Cardápio, pedidos sem comissão, mesas, importação e pedido em grupo.</p>
          {!pro ? (
            <p className="mt-6 rounded-2xl bg-fundo py-3 text-center text-sm font-bold">Seu plano atual</p>
          ) : pago ? (
            <button onClick={cancelar} className="mt-6 w-full rounded-2xl border border-linha py-3 text-sm font-semibold">Voltar para o Grátis</button>
          ) : null}
        </div>

        {/* Pro */}
        <div className={`relative rounded-3xl bg-tinta p-6 text-white shadow-lg ${pago ? "ring-2 ring-[#E64980]" : ""}`}>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-bold">Pro <SeloPro /></p>
            <div className="flex rounded-full bg-white/10 p-1 text-xs font-bold">
              {(["mensal", "anual"] as Ciclo[]).map((c) => (
                <button key={c} onClick={() => setCiclo(c)} className={`rounded-full px-3 py-1.5 ${ciclo === c ? "bg-white text-[#1a1a1a]" : "text-white/70"}`}>
                  {c === "mensal" ? "Mensal" : "Anual −22%"}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-4xl font-extrabold">{brl(preco.mes)}<span className="text-base font-semibold text-white/60">/mês</span></p>
          <p className="text-sm text-white/60">{preco.nota}</p>
          <p className="mt-4 text-sm text-white/85">Tudo do Grátis, mais dashboard completo, entregas com mapa, iFood, webhook e API.</p>
          {pago ? (
            <p className="mt-6 rounded-2xl bg-white/10 py-3 text-center text-sm font-bold">Seu plano atual · {assinatura.ciclo}</p>
          ) : (
            <button onClick={assinar} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 font-bold text-[#1a1a1a]">
              <Sparkles className="size-4" /> Assinar o Pro
            </button>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-linha text-left">
              <th className="p-4 font-bold">O que vem em cada plano</th>
              <th className="w-24 p-4 text-center font-bold">Grátis</th>
              <th className="w-24 p-4 text-center font-bold">Pro</th>
            </tr>
          </thead>
          {COMPARATIVO.map((g) => (
            <tbody key={g.grupo}>
              <tr><td colSpan={3} className="bg-fundo px-4 py-2 text-xs font-bold uppercase tracking-wide text-suave">{g.grupo}</td></tr>
              {g.itens.map((i) => (
                <tr key={i.t} className="border-b border-linha last:border-0">
                  <td className="p-4">{i.t}</td>
                  <td className="p-4 text-center"><Marca v={i.gratis} /></td>
                  <td className="p-4 text-center"><Marca v={i.pro} /></td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </section>

      {/* Só para apresentar o protótipo */}
      <section className="rounded-3xl border-2 border-dashed border-linha p-5">
        <p className="font-bold">Modo apresentação</p>
        <p className="text-sm text-suave">Troque o plano para mostrar a diferença. Isso não existe no sistema final.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            { t: "Grátis", a: { plano: "gratis" as const, desde: undefined } },
            { t: "Pro", a: { plano: "pro" as const, desde: Date.now() } },
          ].map((o) => (
            <button key={o.t} onClick={() => { mudar(o.a); setAviso(""); }} className="rounded-full border border-linha bg-white px-4 py-2 text-sm font-semibold hover:bg-fundo">
              {o.t}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function Marca({ v }: { v: boolean | string }) {
  if (typeof v === "string") return <span className="text-xs font-bold">{v}</span>;
  return v ? <Check className="mx-auto size-5 text-green-600" aria-label="Tem" /> : <Minus className="mx-auto size-5 text-linha" aria-label="Não tem" />;
}

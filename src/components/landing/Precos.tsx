"use client";

import { Check, ChevronDown, Minus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { brl } from "@/lib/formato";
import { COMPARATIVO, PRECO_PRO, type Ciclo } from "@/lib/planos";

const GRATIS = ["Cardápio digital com a sua marca", "Importa PDF, planilha e texto", "Link e QR code do cardápio", "Pratos em tela cheia (modo reels)", "Assistente que tira dúvidas", "Link direto para cada prato"];
const PRO = ["Tudo do Grátis", "Pedidos pelo cardápio, sem comissão", "Pedido em grupo e conta dividida", "Dashboard de vendas", "Entregas com mapa e app do entregador", "iFood, webhook e API", "Cardápio sem o selo do sistema"];

export function Precos() {
  const [ciclo, setCiclo] = useState<Ciclo>("anual");
  const [tabela, setTabela] = useState(false);
  const p = PRECO_PRO[ciclo];

  return (
    <div>
      <div className="mx-auto flex w-fit rounded-lg border border-linha bg-white p-1">
        {(["mensal", "anual"] as Ciclo[]).map((c) => (
          <button key={c} onClick={() => setCiclo(c)} aria-pressed={ciclo === c} className={`rounded-md px-5 py-2 transition-colors ${ciclo === c ? "bg-tinta text-white" : "text-suave"}`}>
            {c === "mensal" ? "Mensal" : <>Anual <span className={ciclo === c ? "text-[#ffb3ad]" : "text-[#b8281f]"}>−22%</span></>}
          </button>
        ))}
      </div>

      <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 gap-3 md:grid-cols-2">
        <div className="flex flex-col rounded-[14px] border-[1.5px] border-pimenta bg-white p-8 text-left lg:p-10">
          <p className="font-display text-3xl">Grátis</p>
          <p className="mt-1 text-suave">Seu cardápio no ar, para o cliente ver.</p>
          <p className="mt-6 font-display text-5xl sm:text-6xl">R$ 0</p>
          <p className="text-suave">para sempre, sem cartão</p>
          <ul className="mt-6 flex-1 space-y-2.5 text-[17px]">
            {GRATIS.map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-5 shrink-0 text-pimenta" /> {t}</li>)}
          </ul>
          <Link href="/entrar?modo=criar" className="botao-fomi botao-primario mt-8">Criar meu cardápio grátis</Link>
        </div>

        <div className="flex flex-col rounded-[14px] border border-linha bg-white p-8 text-left lg:p-10">
          <p className="flex items-baseline justify-between gap-3"><span className="font-display text-3xl">Pro</span><span className="text-suave">Em breve</span></p>
          <p className="mt-1 text-suave">Para receber pedidos e integrar tudo.</p>
          <p className="mt-6 font-display text-5xl sm:text-6xl">{brl(p.mes)}<span className="text-lg text-suave">/mês</span></p>
          <p className="text-suave">{p.nota}</p>
          <ul className="mt-6 flex-1 space-y-2.5 text-[17px]">
            {PRO.map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-5 shrink-0 text-pimenta" /> {t}</li>)}
          </ul>
          <Link href="/painel/plano" className="botao-fomi botao-contorno mt-8">Quero ser avisado</Link>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-4xl text-center">
        <button onClick={() => setTabela(!tabela)} aria-expanded={tabela} className="inline-flex items-center gap-1.5 text-base underline-offset-4 hover:underline">
          Comparar tudo <ChevronDown className={`size-4 transition ${tabela ? "rotate-180" : ""}`} />
        </button>
        {tabela && (
          <div className="mt-4 overflow-hidden rounded-3xl bg-white text-left ring-1 ring-linha">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-linha"><th className="p-4 text-left">Recurso</th><th className="w-24 p-4">Grátis</th><th className="w-24 p-4">Pro</th></tr></thead>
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
          </div>
        )}
      </div>
    </div>
  );
}

function Marca({ v }: { v: boolean | string }) {
  if (typeof v === "string") return <span className="text-xs font-bold">{v}</span>;
  return v ? <Check className="mx-auto size-5 text-pimenta" aria-label="Tem" /> : <Minus className="mx-auto size-5 text-black/20" aria-label="Não tem" />;
}

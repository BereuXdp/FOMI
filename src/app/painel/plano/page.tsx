"use client";

import { Bell, Check, Minus } from "lucide-react";
import { useEffect, useState } from "react";
import { usePlano } from "@/components/plano";
import { api } from "@/lib/api";
import { brl } from "@/lib/formato";
import { MARCA } from "@/lib/marca";
import { COMPARATIVO, PRECO_PRO, type Ciclo } from "@/lib/planos";
import { useSessao } from "@/lib/sessao";

export default function PaginaPlano() {
  const { assinatura } = usePlano();
  const email = useSessao((s) => s.email);
  const [ciclo, setCiclo] = useState<Ciclo>(assinatura.ciclo);
  const preco = PRECO_PRO[ciclo];
  // pediu para ser avisado quando o Pro abrir (undefined = ainda carregando)
  const [avisado, setAvisado] = useState<string | null>();
  const [erro, setErro] = useState("");
  useEffect(() => {
    api<{ em: string | null }>("/api/painel/aviso-pro").then((r) => setAvisado(r.em), () => setAvisado(null));
  }, []);
  const quero = async () => {
    setErro("");
    try {
      setAvisado((await api<{ em: string }>("/api/painel/aviso-pro", "POST")).em);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para registrar.");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-extrabold">Seu plano</h1>
        <p className="text-suave">Você está no plano Grátis. O Pro, com pedidos pelo cardápio, chega em breve.</p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        {/* Grátis */}
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-2 ring-tinta">
          <p className="font-bold">Grátis</p>
          <p className="mt-2 text-4xl font-extrabold">R$ 0</p>
          <p className="text-sm text-suave">para sempre</p>
          <p className="mt-4 text-sm">Cardápio completo com a sua marca, QR code por mesa, importação, modo reels e assistente. Mostra o selo do {MARCA.nome} no cardápio.</p>
          <p className="mt-6 rounded-2xl bg-fundo py-3 text-center text-sm font-bold">Seu plano atual</p>
        </div>

        {/* Pro */}
        <div className="relative rounded-3xl bg-tinta p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-bold">Pro <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">Em breve</span></p>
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
          <p className="mt-4 text-sm text-white/85">Tudo do Grátis, mais pedidos pelo cardápio, pedido em grupo, dashboard, entregas com mapa, iFood, webhook e cardápio sem o selo.</p>
          {avisado ? (
            <p role="status" className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-white/10 py-3 text-center text-sm font-bold">
              <Check className="size-4" /> Combinado: avisamos em {email} quando abrir
            </p>
          ) : (
            <button onClick={quero} disabled={avisado === undefined} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 font-bold text-[#1a1a1a] disabled:opacity-60">
              <Bell className="size-4" /> Quero ser avisado
            </button>
          )}
          {erro && <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{erro}</p>}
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

    </div>
  );
}

function Marca({ v }: { v: boolean | string }) {
  if (typeof v === "string") return <span className="text-xs font-bold">{v}</span>;
  return v ? <Check className="mx-auto size-5 text-green-600" aria-label="Tem" /> : <Minus className="mx-auto size-5 text-linha" aria-label="Não tem" />;
}

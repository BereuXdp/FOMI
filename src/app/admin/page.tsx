"use client";

import { ArrowLeft, Check, Crown, Download, Loader2, Megaphone, MessageCircle, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FomiLogo } from "@/components/Logo";
import { api } from "@/lib/api";
import { fone } from "@/lib/formato";
import { useSessao } from "@/lib/sessao";
import type { ContaAdmin } from "@/app/api/admin/usuarios/route";

const data = (v: string | null) => (v ? new Date(v).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "—");
const zap = (n: string) => (n.startsWith("55") && n.length >= 12 ? fone(n.slice(2)) : n ? `+${n}` : "—");
const proAtivo = (c: ContaAdmin) => !!c.pro_ate && new Date(c.pro_ate) > new Date();

/** Todas as contas: leads (WhatsApp), cardápios, uso, e Pro liberado na mão. */
export default function Admin() {
  const router = useRouter();
  const { email, admin, carregado, carregar } = useSessao();
  useEffect(() => { if (!carregado) carregar(); }, [carregado, carregar]);
  useEffect(() => { if (carregado && !email) router.replace("/entrar?volta=/admin"); }, [carregado, email, router]);

  const [contas, setContas] = useState<ContaAdmin[] | null>(null);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<"todas" | "confirmadas" | "pendentes" | "pro">("todas");
  const [ocupado, setOcupado] = useState<number | null>(null);
  const buscar = () => api<ContaAdmin[]>("/api/admin/usuarios").then(setContas, (e) => setErro(e.message));
  useEffect(() => { if (admin) buscar(); }, [admin]);

  const mudar = async (id: number, corpo: object) => {
    setOcupado(id);
    try {
      await api("/api/admin/usuarios", "PATCH", { id, ...corpo });
      await buscar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu certo.");
    }
    setOcupado(null);
  };

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const digitos = t.replace(/\D/g, "");
    return (contas ?? []).filter((c) =>
      (filtro === "todas" || (filtro === "confirmadas" && c.whatsapp_ok) || (filtro === "pendentes" && !c.whatsapp_ok) || (filtro === "pro" && proAtivo(c))) &&
      (!t || c.email.includes(t) || c.nome.toLowerCase().includes(t) || (digitos.length >= 3 && c.whatsapp.includes(digitos)) || c.cardapios.some((x) => x.nome?.toLowerCase().includes(t) || x.slug.includes(t))),
    );
  }, [contas, busca, filtro]);

  if (!carregado || !email) return <Loader2 className="mx-auto mt-20 size-6 animate-spin text-suave" aria-label="Carregando" />;
  if (!admin)
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-lg font-bold">Esta página é só para administradores.</p>
          <Link href="/painel" className="font-semibold underline">Voltar para o painel</Link>
        </div>
      </div>
    );

  const semana = Date.now() - 7 * 86400e3;
  const numeros = contas && [
    { t: "Contas", v: contas.length },
    { t: "WhatsApp confirmado", v: contas.filter((c) => c.whatsapp_ok).length },
    { t: "Novas em 7 dias", v: contas.filter((c) => new Date(c.criado_em).getTime() > semana).length },
    { t: "Com Pro liberado", v: contas.filter(proAtivo).length },
  ];

  return (
    <div className="visual-marca min-h-dvh">
      <header className="flex items-center gap-4 border-b border-linha bg-white px-4 py-3 sm:px-8">
        <FomiLogo tamanho={28} />
        <span className="rounded-full bg-tinta px-2.5 py-1 text-xs font-bold text-white">Admin</span>
        <Link href="/admin/propagandas" className="ml-auto flex items-center gap-1.5 text-sm font-semibold"><Megaphone className="size-4" /> Propagandas</Link>
        <Link href="/painel" className="flex items-center gap-1.5 text-sm font-semibold"><ArrowLeft className="size-4" /> Painel</Link>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-4xl font-extrabold">Contas</h1>
            <p className="text-suave">Quem se cadastrou, o WhatsApp de cada um e quanto estão usando.</p>
          </div>
          <a href="/api/admin/usuarios?csv=1" className="flex items-center gap-2 rounded-2xl bg-tinta px-4 py-2.5 text-sm font-bold text-white"><Download className="size-4" /> Baixar planilha de leads</a>
        </div>

        {numeros && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {numeros.map((n) => (
              <div key={n.t} className="rounded-3xl bg-white p-5 shadow-sm">
                <p className="text-sm text-suave">{n.t}</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums">{n.v}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-suave" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por e-mail, nome, WhatsApp ou cardápio" className="w-full rounded-2xl border border-linha bg-white py-2.5 pl-10 pr-3 outline-none focus:border-tinta" />
          </label>
          {(["todas", "confirmadas", "pendentes", "pro"] as const).map((f) => (
            <button key={f} onClick={() => setFiltro(f)} aria-pressed={filtro === f} className={`rounded-full px-3.5 py-2 text-sm font-semibold ${filtro === f ? "bg-tinta text-white" : "bg-white"}`}>
              {{ todas: "Todas", confirmadas: "WhatsApp confirmado", pendentes: "Sem confirmar", pro: "Com Pro" }[f]}
            </button>
          ))}
        </div>

        {erro && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{erro}</p>}
        {!contas && !erro && <div className="h-64 animate-pulse rounded-3xl bg-white" />}

        {contas && (
          <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-linha text-xs uppercase tracking-wide text-suave">
                <tr>
                  <th className="px-4 py-3 font-semibold">Conta</th>
                  <th className="px-4 py-3 font-semibold">WhatsApp</th>
                  <th className="px-4 py-3 font-semibold">Cardápios</th>
                  <th className="px-4 py-3 text-right font-semibold">Pessoas 30d</th>
                  <th className="px-4 py-3 font-semibold">Criada · último acesso</th>
                  <th className="px-4 py-3 font-semibold">Pro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {lista.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="px-4 py-3">
                      <b className="block">{c.nome || "—"}</b>
                      <span className="text-suave">{c.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      {c.whatsapp ? (
                        <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold hover:underline">
                          <MessageCircle className="size-4 text-[#25D366]" /> {zap(c.whatsapp)}
                        </a>
                      ) : "—"}
                      {c.whatsapp_ok ? (
                        <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-green-700"><Check className="size-3.5" /> confirmado</span>
                      ) : (
                        <button disabled={ocupado === c.id} onClick={() => mudar(c.id, { whatsappOk: true })} className="mt-1 text-xs font-semibold text-amber-700 underline">
                          não confirmado · confirmar na mão
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {c.cardapios.map((x) => (
                        <a key={x.slug} href={`/loja/${x.slug}`} target="_blank" rel="noreferrer" className="block truncate hover:underline">{x.nome || x.slug}</a>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.pessoas30}</td>
                    <td className="px-4 py-3 text-suave">{data(c.criado_em)} · {data(c.ultimo_login)}</td>
                    <td className="px-4 py-3">
                      {proAtivo(c) ? (
                        <span className="flex items-center gap-1 font-semibold text-violet-700"><Crown className="size-4" /> até {data(c.pro_ate)}</span>
                      ) : <span className="text-suave">Grátis</span>}
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {[7, 30, 365].map((d) => (
                          <button key={d} disabled={ocupado === c.id} onClick={() => mudar(c.id, { proDias: d })} className="rounded-full border border-linha px-2 py-0.5 text-xs font-semibold hover:bg-fundo disabled:opacity-40">
                            +{d === 365 ? "1 ano" : `${d} dias`}
                          </button>
                        ))}
                        {proAtivo(c) && (
                          <button disabled={ocupado === c.id} onClick={() => confirm(`Tirar o Pro de ${c.email}?`) && mudar(c.id, { proDias: 0 })} className="rounded-full px-2 py-0.5 text-xs font-semibold text-red-600 hover:bg-red-50">
                            tirar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!lista.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-suave">Nenhuma conta encontrada.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

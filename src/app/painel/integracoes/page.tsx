"use client";

import { Bike, Check, Copy, Download, KeyRound, Loader2, Plug, RefreshCw, Webhook, X } from "lucide-react";
import { useState } from "react";
import { Campo, estiloInput, useDialogo } from "@/components/ui";
import { hora } from "@/lib/formato";
import { alternarLoja, deIfood, emitir, ifood, type CardapioIfood } from "@/lib/integracoes";
import { MARCA } from "@/lib/marca";
import { SoPro } from "@/components/plano";
import { useLoja } from "@/lib/store";
import type { EventoWebhook } from "@/lib/tipos";

const EVENTOS: [EventoWebhook, string][] = [
  ["pedido.novo", "Pedido novo"],
  ["pedido.status", "Pedido mudou de etapa"],
  ["loja.status", "Loja abriu ou fechou"],
  ["cardapio.alterado", "Cardápio alterado"],
];

const EM_BREVE = ["99Food", "Rappi", "Aiqfome", "Sistema de PDV / caixa", "Nota fiscal (NFC-e)", "Google Meu Negócio"];

function Interruptor({ ligado, mudar, rotulo }: { ligado: boolean; mudar: () => void; rotulo: string }) {
  return (
    <button role="switch" aria-checked={ligado} aria-label={rotulo} onClick={mudar} className={`h-6 w-10 shrink-0 rounded-full p-0.5 transition ${ligado ? "bg-green-600" : "bg-linha"}`}>
      <span className={`block size-5 rounded-full bg-white shadow transition ${ligado ? "translate-x-4" : ""}`} />
    </button>
  );
}

function Selo({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${ok ? "bg-green-100 text-green-800" : "bg-fundo text-suave"}`}>
      <span className={`size-1.5 rounded-full ${ok ? "bg-green-600" : "bg-suave"}`} /> {texto}
    </span>
  );
}

export default function Pagina() {
  return <SoPro recurso="integracoes"><Integracoes /></SoPro>;
}

function Integracoes() {
  const { integracoes, salvarIntegracoes, logIntegracoes, registrar, loja, importar, categorias, produtos } = useLoja();
  const { confirmar, dialogo } = useDialogo();
  const f = integracoes.ifood;
  const w = integracoes.webhook;
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; t: string } | null>(null);
  const [previa, setPrevia] = useState<CardapioIfood | null>(null);
  const [copiado, setCopiado] = useState(false);

  const rodar = async (nome: string, fn: () => Promise<string>) => {
    setOcupado(nome); setAviso(null);
    try { setAviso({ ok: true, t: await fn() }); }
    catch (e) { const t = e instanceof Error ? e.message : "Erro"; setAviso({ ok: false, t }); registrar("iFood", t, false); }
    finally { setOcupado(null); }
  };

  const conectar = () =>
    rodar("conectar", async () => {
      const r = await ifood<{ nome: string }>("testar");
      const st = await ifood<{ aberta: boolean; estado: string; interrupcaoId?: string }>("status");
      salvarIntegracoes("ifood", { ativo: true, nomeLoja: r.nome, estado: st.estado, interrupcaoId: st.interrupcaoId, ultimaSync: Date.now() });
      registrar("iFood", `Conectado a ${r.nome}`);
      return `Conectado a ${r.nome}. No iFood a loja está ${st.aberta ? "aberta" : "fechada"}.`;
    });

  const verStatus = () =>
    rodar("status", async () => {
      const st = await ifood<{ aberta: boolean; estado: string; mensagem?: string; interrupcaoId?: string }>("status");
      salvarIntegracoes("ifood", { estado: st.estado, interrupcaoId: st.interrupcaoId, ultimaSync: Date.now() });
      return `No iFood a loja está ${st.aberta ? "aberta" : "fechada"}${st.mensagem ? `: ${st.mensagem}` : ""}.`;
    });

  const puxarCardapio = () =>
    rodar("cardapio", async () => {
      const c = await ifood<CardapioIfood>("cardapio");
      setPrevia(c);
      const n = c.categorias.reduce((s, x) => s + x.itens.length, 0);
      return `Encontrei ${n} produtos em ${c.categorias.length} categorias no iFood.`;
    });

  const trazer = async (modo: "somar" | "substituir") => {
    if (modo === "substituir" && !(await confirmar("Substituir o cardápio?", "O cardápio atual será trocado pelo do iFood.", "Substituir"))) return;
    const { categorias: c, produtos: p } = deIfood(previa!);
    importar(c, p, modo);
    emitir("cardapio.alterado", { origem: "ifood", produtos: p.length });
    registrar("iFood", `Cardápio importado: ${p.length} produtos`);
    setPrevia(null);
    setAviso({ ok: true, t: `${p.length} produtos do iFood agora estão no seu cardápio.` });
  };

  const desconectar = async () => {
    if (!(await confirmar("Desconectar do iFood?", "A loja deixa de abrir e fechar junto com o iFood.", "Desconectar"))) return;
    salvarIntegracoes("ifood", { ativo: false, nomeLoja: undefined, interrupcaoId: undefined, estado: undefined });
    registrar("iFood", "Desconectado");
  };

  const testarWebhook = () =>
    rodar("webhook", async () => {
      const r = await fetch("/api/integracoes/webhook", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: w.url, evento: "teste", dados: { loja: loja.nome, mensagem: "Teste de integração" } }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro ?? `O endereço respondeu ${d.status}`);
      registrar("Webhook", `Teste enviado (resposta ${d.status})`);
      return `Teste enviado. O endereço respondeu ${d.status}.`;
    });

  const gerarChave = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    salvarIntegracoes("api", { chave: "cdp_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("") });
  };

  const baixarJson = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ loja, categorias, produtos }, null, 2)], { type: "application/json" }));
    a.download = `cardapio-${loja.slug}.json`;
    a.click();
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold">Integrações</h1>
        <p className="text-suave">Conecte o {MARCA.nome} ao iFood e a outros sistemas.</p>
      </div>

      {aviso && (
        <p className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-semibold ${aviso.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {aviso.ok ? <Check className="mt-0.5 size-4 shrink-0" /> : <X className="mt-0.5 size-4 shrink-0" />} {aviso.t}
        </p>
      )}

      {/* ------------------------------------------------------------ iFood */}
      <section className="space-y-5 rounded-3xl bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-fundo"><Bike className="size-6" /></span>
          <div className="flex-1">
            <h2 className="text-lg font-bold">iFood</h2>
            <p className="text-sm text-suave">Abrir e fechar a loja junto e puxar o cardápio, pela API oficial do iFood.</p>
          </div>
          <Selo ok={f.ativo} texto={f.ativo ? `Conectado${f.demo ? " (demonstração)" : ""}` : "Desconectado"} />
        </div>

        {!f.ativo ? (
          <div className="space-y-4">
            <div className="flex gap-1 rounded-full bg-fundo p-1 text-sm">
              {([[true, "Demonstração"], [false, "Credenciais reais"]] as const).map(([v, t]) => (
                <button key={t} onClick={() => salvarIntegracoes("ifood", { demo: v })} className={`flex-1 rounded-full py-2 font-semibold ${f.demo === v ? "bg-white shadow-sm" : "text-suave"}`}>{t}</button>
              ))}
            </div>
            {f.demo ? (
              <p className="text-sm text-suave">Simula o iFood para você apresentar o sistema sem precisar de conta de desenvolvedor. Nada é enviado ao iFood.</p>
            ) : (
              <>
                <div className="rounded-2xl bg-fundo p-4 text-sm text-suave">
                  <p className="font-semibold text-tinta">Como conseguir as credenciais</p>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                    <li>Crie uma conta no Portal do Desenvolvedor iFood e cadastre um aplicativo.</li>
                    <li>Copie o Client ID e o Client Secret do aplicativo.</li>
                    <li>No Portal do Parceiro, a loja autoriza o aplicativo. O Merchant ID é o código da loja.</li>
                  </ol>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Campo rotulo="Client ID"><input className={estiloInput} value={f.clientId} onChange={(e) => salvarIntegracoes("ifood", { clientId: e.target.value.trim() })} autoComplete="off" /></Campo>
                  <Campo rotulo="Client Secret"><input type="password" className={estiloInput} value={f.clientSecret} onChange={(e) => salvarIntegracoes("ifood", { clientSecret: e.target.value.trim() })} autoComplete="off" /></Campo>
                  <Campo rotulo="Merchant ID"><input className={estiloInput} value={f.merchantId} onChange={(e) => salvarIntegracoes("ifood", { merchantId: e.target.value.trim() })} autoComplete="off" /></Campo>
                </div>
              </>
            )}
            <button
              onClick={conectar}
              disabled={!!ocupado || (!f.demo && (!f.clientId || !f.clientSecret || !f.merchantId))}
              className="flex items-center gap-2 rounded-2xl bg-tinta px-5 py-3 font-bold text-white disabled:opacity-40"
            >
              {ocupado === "conectar" ? <Loader2 className="size-4 animate-spin" /> : <Plug className="size-4" />} Conectar ao iFood
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-fundo p-4">
                <p className="text-xs text-suave">Loja no iFood</p>
                <p className="font-bold">{f.nomeLoja}</p>
              </div>
              <div className="rounded-2xl bg-fundo p-4">
                <p className="text-xs text-suave">Situação no iFood</p>
                <p className="font-bold">{f.estado === "OK" ? "Aberta" : f.estado === "CLOSED" ? "Fechada" : f.estado ?? "—"}</p>
              </div>
              <div className="rounded-2xl bg-fundo p-4">
                <p className="text-xs text-suave">Última sincronização</p>
                <p className="font-bold">{f.ultimaSync ? hora(f.ultimaSync) : "—"}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-linha p-4">
              <div className="flex-1">
                <p className="font-bold">Abrir e fechar junto com o iFood</p>
                <p className="text-sm text-suave">Quando você fechar a loja aqui, ela fecha no iFood também (por até 12 horas ou até você reabrir).</p>
              </div>
              <Interruptor rotulo="Sincronizar abrir e fechar" ligado={f.sincronizarStatus} mudar={() => salvarIntegracoes("ifood", { sincronizarStatus: !f.sincronizarStatus })} />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => rodar("loja", async () => (await alternarLoja(!loja.aberta)).texto)}
                disabled={!!ocupado}
                className={`rounded-2xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 ${loja.aberta ? "bg-red-600" : "bg-green-600"}`}
              >
                {ocupado === "loja" ? "Enviando…" : loja.aberta ? "Fechar a loja agora" : "Abrir a loja agora"}
              </button>
              <button onClick={verStatus} disabled={!!ocupado} className="flex items-center gap-2 rounded-2xl border border-linha px-4 py-2.5 text-sm font-semibold">
                <RefreshCw className={`size-4 ${ocupado === "status" ? "animate-spin" : ""}`} /> Conferir no iFood
              </button>
              <button onClick={puxarCardapio} disabled={!!ocupado} className="flex items-center gap-2 rounded-2xl border border-linha px-4 py-2.5 text-sm font-semibold">
                {ocupado === "cardapio" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Puxar cardápio do iFood
              </button>
              <button onClick={desconectar} className="ml-auto text-sm font-semibold text-suave underline">Desconectar</button>
            </div>

            {previa && (
              <div className="space-y-3 rounded-2xl border border-linha p-4">
                <p className="font-bold">Cardápio encontrado no iFood</p>
                <ul className="max-h-56 space-y-2 overflow-auto text-sm">
                  {previa.categorias.map((c) => (
                    <li key={c.nome}>
                      <b>{c.nome}</b> <span className="text-suave">· {c.itens.map((i) => i.nome).join(", ")}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => trazer("somar")} className="rounded-2xl bg-tinta px-4 py-2.5 text-sm font-bold text-white">Somar ao meu cardápio</button>
                  <button onClick={() => trazer("substituir")} className="rounded-2xl border border-linha px-4 py-2.5 text-sm font-semibold">Substituir meu cardápio</button>
                  <button onClick={() => setPrevia(null)} className="px-2 text-sm text-suave">Cancelar</button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------ Webhook */}
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-tinta text-white"><Webhook className="size-6" /></span>
          <div className="flex-1">
            <h2 className="text-lg font-bold">Webhook</h2>
            <p className="text-sm text-suave">Avisa outro sistema na hora (PDV, ERP, Zapier, Make, n8n) quando algo acontece aqui.</p>
          </div>
          <Interruptor rotulo="Ligar webhook" ligado={w.ativo} mudar={() => salvarIntegracoes("webhook", { ativo: !w.ativo })} />
        </div>
        <Campo rotulo="Endereço que vai receber os avisos (https)">
          <input className={estiloInput} value={w.url} onChange={(e) => salvarIntegracoes("webhook", { url: e.target.value.trim() })} placeholder="https://seu-sistema.com/webhooks/cardapio" />
        </Campo>
        <div className="flex flex-wrap gap-2">
          {EVENTOS.map(([ev, t]) => {
            const on = w.eventos.includes(ev);
            return (
              <button key={ev} onClick={() => salvarIntegracoes("webhook", { eventos: on ? w.eventos.filter((x) => x !== ev) : [...w.eventos, ev] })}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${on ? "border-tinta bg-tinta text-white" : "border-linha"}`}>
                {t}
              </button>
            );
          })}
        </div>
        <button onClick={testarWebhook} disabled={!w.url || !!ocupado} className="rounded-2xl border border-linha px-4 py-2.5 text-sm font-semibold disabled:opacity-40">
          {ocupado === "webhook" ? "Enviando…" : "Enviar um teste"}
        </button>
      </section>

      {/* ------------------------------------------------------------ API própria */}
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-fundo"><KeyRound className="size-6" /></span>
          <div className="flex-1">
            <h2 className="text-lg font-bold">API do {MARCA.nome}</h2>
            <p className="text-sm text-suave">Para outros sistemas puxarem o cardápio e os pedidos, ou abrirem e fecharem a loja.</p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">Liga junto com o banco de dados</span>
        </div>
        {integracoes.api.chave ? (
          <div className="flex items-center gap-2 rounded-2xl bg-fundo p-3 font-mono text-sm">
            <span className="flex-1 truncate">{integracoes.api.chave}</span>
            <button onClick={() => { navigator.clipboard.writeText(integracoes.api.chave!); setCopiado(true); setTimeout(() => setCopiado(false), 1500); }} className="flex items-center gap-1 font-sans font-semibold">
              <Copy className="size-4" /> {copiado ? "Copiada" : "Copiar"}
            </button>
            <button onClick={gerarChave} className="font-sans text-suave underline">Trocar</button>
          </div>
        ) : (
          <button onClick={gerarChave} className="rounded-2xl bg-tinta px-4 py-2.5 text-sm font-bold text-white">Gerar chave de API</button>
        )}
        <div className="overflow-x-auto rounded-2xl border border-linha">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-linha">
              {[
                ["GET", "/api/v1/cardapio", "Categorias e produtos com preços"],
                ["GET", "/api/v1/pedidos?desde=…", "Pedidos novos (para o PDV / caixa)"],
                ["POST", "/api/v1/pedidos/{id}/status", "Mudar a etapa de um pedido"],
                ["POST", "/api/v1/loja/status", "Abrir ou fechar a loja"],
              ].map(([m, c, d]) => (
                <tr key={c}>
                  <td className="w-16 p-3 font-mono text-xs font-bold">{m}</td>
                  <td className="p-3 font-mono text-xs">{c}</td>
                  <td className="p-3 text-suave">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-suave">
          Enquanto os dados ficam só no navegador, use o arquivo:{" "}
          <button onClick={baixarJson} className="font-semibold text-tinta underline">baixar o cardápio em JSON</button>.
        </p>
      </section>

      {/* ------------------------------------------------------------ Em breve */}
      <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-3 font-bold">Em breve</h2>
        <div className="flex flex-wrap gap-2">
          {EM_BREVE.map((n) => <span key={n} className="rounded-full bg-fundo px-3 py-1.5 text-sm text-suave">{n}</span>)}
        </div>
      </section>

      {/* ------------------------------------------------------------ Histórico */}
      <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-3 font-bold">Histórico</h2>
        {logIntegracoes.length === 0 ? (
          <p className="text-sm text-suave">Nada ainda.</p>
        ) : (
          <ul className="divide-y divide-linha text-sm">
            {logIntegracoes.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-2">
                <span className={`size-2 shrink-0 rounded-full ${l.ok ? "bg-green-600" : "bg-red-500"}`} />
                <span className="w-12 shrink-0 text-suave tabular-nums">{hora(l.em)}</span>
                <span className="w-20 shrink-0 font-semibold">{l.origem}</span>
                <span className="text-suave">{l.texto}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {dialogo}
    </div>
  );
}

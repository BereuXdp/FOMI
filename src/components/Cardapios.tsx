"use client";

import { Check, ChevronsUpDown, Loader2, Plus, Store, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Folha, estiloInput, useDialogo } from "@/components/ui";
import { api } from "@/lib/api";
import { salvarJa, useLoja } from "@/lib/store";

type Item = { id: number; slug: string; nome: string; produtos: number };

/** Troca entre os cardápios da conta (filiais, eventos…) e cria um novo. */
export function TrocarCardapio({ escuro = false, className = "" }: { escuro?: boolean; className?: string }) {
  const nomeAtual = useLoja((s) => s.loja.nome);
  const temProdutos = useLoja((s) => s.produtos.length > 0);
  const [aberto, setAberto] = useState(false);
  const [lista, setLista] = useState<{ lojas: Item[]; ativa: number; max: number } | null>(null);
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState("");
  const [copiar, setCopiar] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const { confirmar, dialogo } = useDialogo();
  const caixa = useRef<HTMLDivElement>(null);

  const carregar = () => api<{ lojas: Item[]; ativa: number; max: number }>("/api/painel/lojas").then(setLista, () => {});
  useEffect(() => { carregar(); }, []);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  // o painel inteiro recarrega com o outro cardápio
  const rodar = async (f: () => Promise<unknown>) => {
    setOcupado(true);
    setErro("");
    try {
      await salvarJa();
      await f();
      location.assign("/painel/cardapio");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu certo.");
      setOcupado(false);
    }
  };
  const abrir = (id: number) => rodar(() => api("/api/painel/lojas", "PATCH", { id }));
  const criar = (e: React.FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2) return setErro("Dê um nome para o cardápio.");
    rodar(() => api("/api/painel/lojas", "POST", { nome: nome.trim(), copiar: temProdutos && copiar }));
  };
  const apagar = async (l: Item) => {
    if (!(await confirmar(`Apagar “${l.nome}”?`, "O cardápio, o link, o QR code e os acessos dele somem para sempre.", "Apagar"))) return;
    try {
      await api("/api/painel/lojas", "DELETE", { id: l.id });
      carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu certo.");
    }
  };

  const varios = (lista?.lojas.length ?? 1) > 1;
  return (
    <div ref={caixa} className={`relative ${className}`}>
      <button
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-label="Trocar de cardápio"
        className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm ${escuro ? "border-white/10 hover:bg-white/5" : "border-linha bg-white hover:bg-fundo"}`}
      >
        <Store className="size-4 shrink-0 opacity-70" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold opacity-60">{varios ? `Cardápio (${lista?.lojas.length})` : "Cardápio"}</span>
          <b className="block truncate">{nomeAtual}</b>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 opacity-60" />
      </button>

      {aberto && (
        <div className="absolute inset-x-0 top-full z-40 mt-1 overflow-hidden rounded-2xl border border-linha bg-white text-tinta shadow-xl">
          <ul className="max-h-72 overflow-y-auto py-1">
            {lista?.lojas.map((l) => (
              <li key={l.id} className="group flex items-center">
                <button disabled={ocupado || l.id === lista.ativa} onClick={() => abrir(l.id)} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-fundo disabled:hover:bg-transparent">
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{l.id === lista.ativa ? nomeAtual : l.nome}</b>
                    <span className="block truncate text-xs text-suave">/{l.slug} · {l.produtos} prato{l.produtos === 1 ? "" : "s"}</span>
                  </span>
                  {l.id === lista.ativa && <Check className="size-4 shrink-0 text-green-600" aria-label="Aberto agora" />}
                </button>
                {l.id !== lista.ativa && (
                  <button onClick={() => apagar(l)} aria-label={`Apagar ${l.nome}`} className="mr-1 grid size-8 shrink-0 place-items-center rounded-full text-suave hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {erro && !criando && <p className="px-3 pb-2 text-xs font-semibold text-red-600">{erro}</p>}
          <button
            disabled={!lista || lista.lojas.length >= lista.max}
            onClick={() => { setAberto(false); setCriando(true); setNome(""); setErro(""); }}
            className="flex w-full items-center gap-2 border-t border-linha px-3 py-3 text-sm font-bold hover:bg-fundo disabled:opacity-40"
          >
            <Plus className="size-4" /> Novo cardápio
          </button>
        </div>
      )}

      <Folha aberta={criando} fechar={() => setCriando(false)} titulo="Novo cardápio" largura="max-w-md">
        <form onSubmit={criar} className="space-y-4 px-5 py-5">
          <p className="text-sm text-suave">Um cardápio para cada filial, evento ou marca. Cada um tem o próprio link, QR code e acessos.</p>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Nome</span>
            <input autoFocus className={estiloInput} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Filial Centro, Festa Junina 2027" />
          </label>
          {temProdutos && (
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={copiar} onChange={() => setCopiar(!copiar)} />
              <span><b>Começar com uma cópia de “{nomeAtual}”</b><span className="block text-suave">Pratos, categorias e aparência. Depois cada um muda sozinho.</span></span>
            </label>
          )}
          {erro && <p role="alert" className="text-sm font-semibold text-red-600">{erro}</p>}
          <button disabled={ocupado} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-tinta py-3 font-bold text-white disabled:opacity-50">
            {ocupado && <Loader2 className="size-4 animate-spin" />} Criar cardápio
          </button>
        </form>
      </Folha>
      {dialogo}
    </div>
  );
}

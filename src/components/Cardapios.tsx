"use client";

import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { NOME_ESTILO, estiloDe } from "@/lib/formato";
import { Folha, estiloInput, useDialogo } from "@/components/ui";
import { api } from "@/lib/api";
import { salvarJa, useLoja } from "@/lib/store";

type Item = { id: number; slug: string; nome: string; estilo: string; produtos: number };

/** Os cardápios da conta (filiais, eventos…) lado a lado, com o tema de cada um: abre, cria e apaga. */
export function TrocarCardapio({ rotulo = "Seus cardápios:", className = "" }: { rotulo?: string; className?: string }) {
  const nomeAtual = useLoja((s) => s.loja.nome);
  const temProdutos = useLoja((s) => s.produtos.length > 0);
  const [lista, setLista] = useState<{ lojas: Item[]; ativa: number; max: number } | null>(null);
  const [criando, setCriando] = useState(false);
  const [nome, setNome] = useState("");
  const [copiar, setCopiar] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const { confirmar, dialogo } = useDialogo();

  const carregar = () => api<{ lojas: Item[]; ativa: number; max: number }>("/api/painel/lojas").then(setLista, () => {});
  useEffect(() => { carregar(); }, []);

  // o painel inteiro recarrega com o outro cardápio
  const rodar = async (f: () => Promise<unknown>) => {
    setOcupado(true);
    setErro("");
    try {
      await salvarJa();
      await f();
      location.assign(location.pathname); // continua na mesma tela, já com o outro cardápio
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

  const estiloAtual = useLoja((s) => estiloDe(s.loja));
  const lojas = lista?.lojas ?? [];
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-suave">{rotulo}</span>
        {(lojas.length ? lojas : [{ id: 0, slug: "", nome: nomeAtual, estilo: estiloAtual, produtos: 0 }]).map((l) => {
          const ativo = !lista || l.id === lista.ativa;
          const estilo = ativo ? estiloAtual : l.estilo;
          return (
            <span key={l.id} className={`flex items-center rounded-[.625rem] border ${ativo ? "border-tinta bg-tinta text-white" : "border-linha bg-white"}`}>
              <button
                disabled={ocupado || ativo}
                onClick={() => abrir(l.id)}
                aria-current={ativo || undefined}
                title={ativo ? "Cardápio aberto agora" : `Abrir “${l.nome}”`}
                className={`flex items-center gap-2 py-2 pl-3.5 text-sm font-bold ${ativo ? "pr-3.5" : "pr-2 hover:opacity-70"}`}
              >
                {ativo && <Check className="size-4" />}
                <span className="max-w-48 truncate">{ativo ? nomeAtual : l.nome}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${ativo ? "bg-white/15" : "bg-fundo text-suave"}`}>{NOME_ESTILO[estilo ?? "delivery"] ?? "Delivery"}</span>
              </button>
              {!ativo && (
                <button onClick={() => apagar(l)} aria-label={`Apagar ${l.nome}`} className="mr-1 grid size-7 place-items-center rounded-full text-suave hover:bg-red-50 hover:text-red-600">
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </span>
          );
        })}
        <button
          disabled={!lista || lojas.length >= lista.max}
          onClick={() => { setCriando(true); setNome(""); setErro(""); }}
          className="flex items-center gap-1.5 rounded-full border border-dashed border-suave/50 px-3.5 py-2 text-sm font-bold text-suave hover:border-tinta hover:text-tinta disabled:opacity-40"
        >
          {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Novo cardápio
        </button>
      </div>
      {erro && !criando && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{erro}</p>}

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

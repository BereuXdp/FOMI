"use client";

import { ArrowLeft, Bike, Check, ShoppingBag, Store, Trash2, Utensils } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, Campo, Contador, Folha, estiloInput } from "@/components/ui";
import { ROTULO_PAGAMENTO, brl, descreverEscolhas, somaItens } from "@/lib/formato";
import { localizarPedido } from "@/lib/mapa";
import { useLoja } from "@/lib/store";
import type { GrupoPedido, ItemCarrinho, Pagamento, Participante, TipoEntrega } from "@/lib/tipos";

type Props = {
  aberta: boolean;
  fechar: () => void;
  mesa?: number;
  grupo?: GrupoPedido;
  eu?: Participante | null;
};

export function Sacola({ aberta, fechar, mesa, grupo, eu }: Props) {
  const [etapa, setEtapa] = useState<"itens" | "dados">("itens");
  const fecharTudo = () => { setEtapa("itens"); fechar(); };
  return (
    <Folha aberta={aberta} fechar={fecharTudo} titulo={etapa === "itens" ? (grupo ? "Pedido do grupo" : "Sua sacola") : "Finalizar pedido"}>
      {etapa === "itens" ? (
        <Itens grupo={grupo} eu={eu} avancar={() => setEtapa("dados")} fechar={fecharTudo} />
      ) : (
        <Dados mesa={mesa} grupo={grupo} nomeEu={eu?.nome} voltar={() => setEtapa("itens")} />
      )}
    </Folha>
  );
}

function LinhaItem({ i, mudar }: { i: ItemCarrinho; mudar?: (q: number) => void }) {
  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-semibold">{mudar ? "" : `${i.qtd}x `}{i.nome}</p>
        {i.escolhas.length > 0 && <p className="text-xs text-suave">{descreverEscolhas(i.escolhas)}</p>}
        {i.obs && <p className="text-xs italic text-suave">“{i.obs}”</p>}
        <p className="mt-1 text-sm font-bold">{brl(i.precoUnit * i.qtd)}</p>
      </div>
      {mudar && (
        <div className="flex items-center gap-1">
          {i.qtd === 1 && (
            <button aria-label="Remover" onClick={() => mudar(0)} className="grid size-8 place-items-center text-suave hover:text-red-600">
              <Trash2 className="size-4" />
            </button>
          )}
          <Contador pequeno valor={i.qtd} min={i.qtd === 1 ? 1 : 0} mudar={mudar} />
        </div>
      )}
    </li>
  );
}

function Itens({ grupo, eu, avancar, fechar }: { grupo?: GrupoPedido; eu?: Participante | null; avancar: () => void; fechar: () => void }) {
  const { carrinho, mudarQtd, mudarQtdGrupo, marcarPronto, loja } = useLoja();
  const itens = grupo ? grupo.itens : carrinho;
  const subtotal = somaItens(itens);
  const faltaMinimo = Math.max(0, loja.pedidoMinimo - subtotal);

  if (!itens.length)
    return (
      <div className="grid place-items-center gap-3 px-5 py-14 text-center">
        <ShoppingBag className="size-10 text-suave" />
        <p className="font-semibold">{grupo ? "Ninguém pediu nada ainda" : "Sua sacola está vazia"}</p>
        <button onClick={fechar} className="text-cor font-semibold">Ver o cardápio</button>
      </div>
    );

  const souDono = grupo && eu && grupo.donoId === eu.id;
  const euPronto = grupo && eu && grupo.prontos.includes(eu.id);
  const dono = grupo?.participantes.find((p) => p.id === grupo.donoId);

  return (
    <>
      <div className="overflow-y-auto px-5">
        {grupo ? (
          grupo.participantes.map((p) => {
            const meus = grupo.itens.filter((i) => i.participanteId === p.id);
            const pronto = grupo.prontos.includes(p.id);
            return (
              <section key={p.id} className="border-b border-linha py-3 last:border-0">
                <div className="flex items-center gap-2.5">
                  <Avatar nome={p.nome} cor={p.cor} />
                  <p className="flex-1 font-bold">
                    {p.nome} {p.id === eu?.id && <span className="font-normal text-suave">(você)</span>}
                  </p>
                  {p.id === grupo.donoId ? (
                    <span className="text-xs text-suave">fecha o pedido</span>
                  ) : pronto ? (
                    <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800"><Check className="size-3" /> Pronto</span>
                  ) : (
                    <span className="text-xs text-suave">escolhendo…</span>
                  )}
                  <span className="w-20 text-right text-sm font-bold tabular-nums">{brl(somaItens(meus))}</span>
                </div>
                <ul className="divide-y divide-linha pl-10">
                  {meus.map((i) => (
                    <LinhaItem key={i.uid} i={i} mudar={p.id === eu?.id ? (q) => mudarQtdGrupo(grupo.codigo, i.uid, q) : undefined} />
                  ))}
                  {!meus.length && <li className="py-2 text-sm text-suave">Nada ainda</li>}
                </ul>
              </section>
            );
          })
        ) : (
          <ul className="divide-y divide-linha">
            {carrinho.map((i) => <LinhaItem key={i.uid} i={i} mudar={(q) => mudarQtd(i.uid, q)} />)}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-linha px-5 py-4">
        <div className="flex justify-between font-bold">
          <span>Subtotal</span>
          <span>{brl(subtotal)}</span>
        </div>
        {faltaMinimo > 0 && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Pedido mínimo de {brl(loja.pedidoMinimo)}: faltam {brl(faltaMinimo)}.
          </p>
        )}
        {!loja.aberta && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">A loja está fechada agora.</p>}

        {grupo && eu && !souDono && (
          <>
            <button
              onClick={() => marcarPronto(grupo.codigo, eu.id, !euPronto)}
              className={`w-full rounded-2xl py-3.5 font-bold ${euPronto ? "border border-linha" : "bg-cor text-white"}`}
            >
              {euPronto ? "Quero mudar meu pedido" : "Terminei de escolher"}
            </button>
            <p className="text-center text-xs text-suave">{dono?.nome ?? "Quem criou o grupo"} fecha e envia o pedido de todos.</p>
          </>
        )}
        {(!grupo || souDono) && (
          <button
            disabled={faltaMinimo > 0 || !loja.aberta}
            onClick={avancar}
            className="bg-cor w-full rounded-2xl py-3.5 font-bold text-white disabled:opacity-40"
          >
            {grupo
              ? `Fechar pedido do grupo (${grupo.prontos.filter((id) => id !== grupo.donoId).length}/${grupo.participantes.length - 1} prontos)`
              : "Continuar"}
          </button>
        )}
      </div>
    </>
  );
}

function Dados({ mesa, grupo, nomeEu, voltar }: { mesa?: number; grupo?: GrupoPedido; nomeEu?: string; voltar: () => void }) {
  const router = useRouter();
  const { loja, carrinho, cliente, fazerPedido } = useLoja();
  const [nome, setNome] = useState((grupo && nomeEu) || cliente.nome);
  const [tel, setTel] = useState(cliente.telefone);
  const [tipo, setTipo] = useState<TipoEntrega>(mesa ? "mesa" : "entrega");
  const [endereco, setEndereco] = useState(cliente.endereco);
  const [pag, setPag] = useState<Pagamento>("pix");
  const [troco, setTroco] = useState("");
  const [divisao, setDivisao] = useState<"cada_um" | "igual">("cada_um");
  const [erro, setErro] = useState("");

  const itens = grupo ? grupo.itens : carrinho;
  const subtotal = somaItens(itens);
  const taxa = tipo === "entrega" ? loja.taxaEntrega : 0;
  const total = subtotal + taxa;

  const [enviando, setEnviando] = useState(false);
  const enviar = async () => {
    if (enviando) return;
    if (nome.trim().length < 2) return setErro("Diga seu nome.");
    if (tipo !== "mesa" && tel.replace(/\D/g, "").length < 10) return setErro("Informe um WhatsApp com DDD.");
    if (tipo === "entrega" && endereco.trim().length < 8) return setErro("Informe o endereço completo.");
    setErro("");
    setEnviando(true);
    let p;
    try {
      p = await fazerPedido(
      {
        cliente: nome.trim(), telefone: tel, tipo, mesa: tipo === "mesa" ? mesa : undefined,
        endereco: tipo === "entrega" ? endereco.trim() : undefined, pagamento: pag,
        trocoPara: pag === "dinheiro" && troco ? Number(troco.replace(",", ".")) : undefined,
      },
      itens,
      grupo ? { participantes: grupo.participantes, divisao } : undefined,
      grupo?.codigo,
      );
    } catch (e) {
      setEnviando(false);
      return setErro(e instanceof Error ? e.message : "Não deu para enviar o pedido.");
    }
    // o aviso de pedido novo para o webhook da loja sai do servidor
    if (p.tipo === "entrega" && p.endereco) localizarPedido(p.id, p.endereco);
    router.push(`/pedido/${p.id}`);
  };

  const Opcao = ({ v, icone, texto, sub }: { v: TipoEntrega; icone: React.ReactNode; texto: string; sub: string }) => (
    <button onClick={() => setTipo(v)} className={`flex flex-1 flex-col items-start gap-1 rounded-2xl border p-3 text-left ${tipo === v ? "border-cor bg-cor-suave" : "border-linha"}`}>
      {icone}
      <span className="font-bold">{texto}</span>
      <span className="text-xs text-suave">{sub}</span>
    </button>
  );

  return (
    <>
      <div className="space-y-5 overflow-y-auto px-5 py-5">
        <button onClick={voltar} className="flex items-center gap-1 text-sm font-semibold text-suave"><ArrowLeft className="size-4" /> Voltar para a sacola</button>

        <div className="flex gap-2">
          {mesa ? (
            <Opcao v="mesa" icone={<Utensils className="text-cor size-5" />} texto={`Mesa ${mesa}`} sub="Levamos até você" />
          ) : (
            <Opcao v="entrega" icone={<Bike className="text-cor size-5" />} texto="Entrega" sub={`${loja.tempoEntrega} · ${brl(loja.taxaEntrega)}`} />
          )}
          {loja.aceitaRetirada && <Opcao v="retirada" icone={<Store className="text-cor size-5" />} texto="Retirar" sub="Sem taxa" />}
        </div>

        <Campo rotulo="Seu nome"><input className={estiloInput} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" /></Campo>
        {tipo !== "mesa" && (
          <Campo rotulo="WhatsApp"><input className={estiloInput} value={tel} onChange={(e) => setTel(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" /></Campo>
        )}
        {tipo === "entrega" && (
          <Campo rotulo="Endereço de entrega">
            <textarea className={estiloInput} rows={2} value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro e complemento" autoComplete="street-address" />
          </Campo>
        )}

        <div>
          <p className="mb-2 text-sm font-semibold">Pagamento {tipo === "entrega" ? "na entrega" : ""}</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ROTULO_PAGAMENTO) as Pagamento[]).map((p) => (
              <button key={p} onClick={() => setPag(p)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${pag === p ? "border-cor bg-cor-suave text-cor" : "border-linha"}`}>
                {ROTULO_PAGAMENTO[p]}
              </button>
            ))}
          </div>
          {pag === "dinheiro" && (
            <input className={`${estiloInput} mt-2`} value={troco} onChange={(e) => setTroco(e.target.value)} inputMode="decimal" placeholder="Troco para quanto? (opcional)" />
          )}
        </div>

        {grupo && (
          <div className="rounded-2xl border border-linha p-4">
            <p className="mb-2 font-bold">Como dividir a conta?</p>
            <div className="mb-3 flex gap-2">
              {([["cada_um", "Cada um paga o seu"], ["igual", "Dividir igual"]] as const).map(([v, t]) => (
                <button key={v} onClick={() => setDivisao(v)} className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold ${divisao === v ? "border-cor bg-cor-suave text-cor" : "border-linha"}`}>{t}</button>
              ))}
            </div>
            <ul className="space-y-1.5 text-sm">
              {dividir(grupo, divisao, taxa).map(({ p, valor }) => (
                <li key={p.id} className="flex items-center gap-2">
                  <Avatar nome={p.nome} cor={p.cor} tamanho="size-6" />
                  <span className="flex-1">{p.nome}</span>
                  <b className="tabular-nums">{brl(valor)}</b>
                </li>
              ))}
            </ul>
            {taxa > 0 && <p className="mt-2 text-xs text-suave">A taxa de entrega é dividida igualmente.</p>}
          </div>
        )}

        <div className="space-y-1 rounded-2xl bg-fundo p-4 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{brl(subtotal)}</span></div>
          <div className="flex justify-between"><span>Entrega</span><span>{taxa ? brl(taxa) : "Grátis"}</span></div>
          <div className="flex justify-between pt-1 text-base font-bold"><span>Total</span><span>{brl(total)}</span></div>
        </div>
        {erro && <p className="text-sm font-semibold text-red-600">{erro}</p>}
      </div>
      <div className="border-t border-linha px-5 py-4">
        <button onClick={enviar} disabled={enviando} className="bg-cor w-full rounded-2xl py-3.5 font-bold text-white disabled:opacity-60">{enviando ? "Enviando..." : `Enviar pedido · ${brl(total)}`}</button>
      </div>
    </>
  );
}

export function dividir(g: Pick<GrupoPedido, "participantes" | "itens">, divisao: "cada_um" | "igual", taxa: number) {
  const n = g.participantes.length || 1;
  const total = somaItens(g.itens) + taxa;
  return g.participantes.map((p) => ({
    p,
    valor: divisao === "igual" ? total / n : somaItens(g.itens.filter((i) => i.participanteId === p.id)) + taxa / n,
  }));
}

"use client";

import { Check, MessageCircle, Utensils } from "lucide-react";
import { useMemo, useState } from "react";
import { Foto } from "@/components/Foto";
import { BotaoFechar, Contador, Folha, estiloInput } from "@/components/ui";
import { brl, novoId } from "@/lib/formato";
import { NomeEtiqueta } from "@/lib/etiquetas";
import type { Escolha, GrupoComplemento, ItemCarrinho, Produto } from "@/lib/tipos";

export function ProdutoFolha({
  produto, fechar, adicionar, textoBotao = "Adicionar", perguntar, soVer, linkWhats,
}: { produto: Produto | null; fechar: () => void; adicionar: (i: ItemCarrinho) => void; textoBotao?: string; perguntar?: (p: Produto) => void; soVer?: boolean; linkWhats?: (p: Produto) => string }) {
  return (
    <Folha aberta={!!produto} fechar={fechar}>
      {produto && soVer ? <SoVer produto={produto} fechar={fechar} perguntar={perguntar} linkWhats={linkWhats} /> : produto && <Conteudo key={produto.id} produto={produto} fechar={fechar} adicionar={adicionar} textoBotao={textoBotao} perguntar={perguntar} />}
    </Folha>
  );
}

function Conteudo({ produto, fechar, adicionar, textoBotao, perguntar }: { produto: Produto; fechar: () => void; adicionar: (i: ItemCarrinho) => void; textoBotao: string; perguntar?: (p: Produto) => void }) {
  // escolhas[grupoId][opcaoId] = quantidade
  const [escolhas, setEscolhas] = useState<Record<string, Record<string, number>>>({});
  const [qtd, setQtd] = useState(1);
  const [obs, setObs] = useState("");
  const [tentou, setTentou] = useState(false);

  const totalNoGrupo = (g: GrupoComplemento) => Object.values(escolhas[g.id] ?? {}).reduce((a, b) => a + b, 0);

  const mudar = (g: GrupoComplemento, opcaoId: string, n: number) =>
    setEscolhas((e) => {
      if (g.max === 1) return { ...e, [g.id]: n > 0 ? { [opcaoId]: 1 } : {} };
      const atual = { ...(e[g.id] ?? {}) };
      const outros = totalNoGrupo(g) - (atual[opcaoId] ?? 0);
      atual[opcaoId] = Math.max(0, Math.min(n, g.max - outros));
      return { ...e, [g.id]: atual };
    });

  const lista: Escolha[] = useMemo(
    () =>
      produto.complementos.flatMap((g) =>
        g.opcoes
          .filter((o) => (escolhas[g.id]?.[o.id] ?? 0) > 0)
          .map((o) => ({ grupoId: g.id, opcaoId: o.id, nome: o.nome, preco: o.preco, qtd: escolhas[g.id][o.id] })),
      ),
    [escolhas, produto],
  );
  const unit = produto.preco + lista.reduce((s, e) => s + e.preco * e.qtd, 0);
  const faltando = produto.complementos.filter((g) => totalNoGrupo(g) < g.min);

  const confirmar = () => {
    if (faltando.length) {
      setTentou(true);
      document.getElementById(`grupo-${faltando[0].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    adicionar({ uid: novoId(), produtoId: produto.id, nome: produto.nome, precoUnit: unit, qtd, escolhas: lista, obs: obs.trim() });
    fechar();
  };

  return (
    <>
      <div className="overflow-y-auto">
        <div className="relative">
          <Foto src={produto.foto} emoji={produto.emoji} alt={produto.nome} className="h-56 w-full sm:h-64" />
          <BotaoFechar onClick={fechar} className="absolute right-3 top-3 shadow" />
        </div>
        <div className="space-y-2 px-5 pt-5">
          <h2 className="text-xl font-extrabold">{produto.nome}</h2>
          <p className="text-suave">{produto.descricao}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-lg font-bold">{brl(produto.preco)}</span>
            {produto.precoAntigo && <span className="text-sm text-suave line-through">{brl(produto.precoAntigo)}</span>}
            {produto.serve > 1 && <span className="rounded-full bg-fundo px-2.5 py-1 text-xs font-semibold">Serve {produto.serve}</span>}
            {produto.tags.map((t) => (
              <span key={t} className="rounded-full bg-fundo px-2.5 py-1 text-xs font-semibold"><NomeEtiqueta id={t} /></span>
            ))}
          </div>
          {perguntar && (
            <button onClick={() => { fechar(); perguntar(produto); }} className="text-cor flex items-center gap-1.5 pt-1 text-sm font-bold">
              <MessageCircle className="size-4" /> Tirar dúvida sobre este prato
            </button>
          )}
        </div>

        {produto.complementos.map((g) => {
          const n = totalNoGrupo(g);
          const erro = tentou && n < g.min;
          return (
            <section key={g.id} id={`grupo-${g.id}`} className="mt-5">
              <div className={`flex items-center justify-between px-5 py-3 ${erro ? "bg-red-50" : "bg-fundo"}`}>
                <div>
                  <h3 className="font-bold">{g.nome}</h3>
                  <p className="text-xs text-suave">
                    {g.max === 1 ? "Escolha 1 opção" : `Escolha até ${g.max}`} · {n}/{g.max}
                  </p>
                </div>
                {g.min > 0 && (
                  <span className={`rounded-md px-2 py-1 text-[11px] font-bold uppercase ${n >= g.min ? "bg-green-100 text-green-800" : "bg-tinta text-white"}`}>
                    {n >= g.min ? <Check className="size-3.5" /> : "Obrigatório"}
                  </span>
                )}
              </div>
              <ul className="divide-y divide-linha px-5">
                {g.opcoes.map((o) => {
                  const q = escolhas[g.id]?.[o.id] ?? 0;
                  return (
                    <li key={o.id} className="flex items-center justify-between gap-3 py-3.5">
                      <div>
                        <p className="font-medium">{o.nome}</p>
                        {o.preco > 0 && <p className="text-sm text-suave">+ {brl(o.preco)}</p>}
                      </div>
                      {g.max === 1 ? (
                        <button
                          aria-label={`Escolher ${o.nome}`}
                          onClick={() => mudar(g, o.id, q ? 0 : 1)}
                          className={`grid size-6 place-items-center rounded-full border-2 ${q ? "border-cor bg-cor" : "border-linha"}`}
                        >
                          {q > 0 && <span className="size-2 rounded-full bg-white" />}
                        </button>
                      ) : q === 0 ? (
                        <button
                          onClick={() => mudar(g, o.id, 1)}
                          disabled={n >= g.max}
                          className="rounded-full border border-linha px-3 py-1.5 text-sm font-semibold text-cor disabled:text-linha"
                        >
                          Adicionar
                        </button>
                      ) : (
                        <Contador pequeno valor={q} mudar={(v) => mudar(g, o.id, v)} />
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <div className="px-5 py-5">
          <label className="mb-1.5 block text-sm font-semibold" htmlFor="obs">Alguma observação?</label>
          <textarea id="obs" rows={2} maxLength={140} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: sem cebola, maionese à parte" className={estiloInput} />
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-linha bg-white px-5 py-4">
        <Contador valor={qtd} min={1} mudar={setQtd} />
        <button onClick={confirmar} className="bg-cor flex flex-1 items-center justify-between rounded-2xl px-5 py-3.5 font-bold text-white active:scale-[.98]">
          <span>{textoBotao}</span>
          <span>{brl(unit * qtd)}</span>
        </button>
      </div>
    </>
  );
}

/** Ficha do prato quando o cardápio é só para ver: sem sacola. */
function SoVer({ produto, fechar, perguntar, linkWhats }: { produto: Produto; fechar: () => void; perguntar?: (p: Produto) => void; linkWhats?: (p: Produto) => string }) {
  return (
    <>
      <div className="overflow-y-auto">
        <div className="relative">
          <Foto src={produto.foto} emoji={produto.emoji} alt={produto.nome} className="h-56 w-full sm:h-64" />
          <BotaoFechar onClick={fechar} className="absolute right-3 top-3 shadow" />
        </div>
        <div className="space-y-2 px-5 py-5">
          <h2 className="text-xl font-extrabold">{produto.nome}</h2>
          <p className="text-suave">{produto.descricao}</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-lg font-bold">{brl(produto.preco)}</span>
            {produto.precoAntigo && <span className="text-sm text-suave line-through">{brl(produto.precoAntigo)}</span>}
            {produto.serve > 1 && <span className="rounded-full bg-fundo px-2.5 py-1 text-xs font-semibold">Serve {produto.serve}</span>}
            {produto.tags.map((t) => <span key={t} className="rounded-full bg-fundo px-2.5 py-1 text-xs font-semibold"><NomeEtiqueta id={t} /></span>)}
          </div>
          {perguntar && (
            <button onClick={() => { fechar(); perguntar(produto); }} className="text-cor flex items-center gap-1.5 pt-1 text-sm font-bold">
              <MessageCircle className="size-4" /> Tirar dúvida sobre este prato
            </button>
          )}
        </div>
        {produto.complementos.map((g) => (
          <section key={g.id} className="pb-2">
            <h3 className="bg-fundo px-5 py-2.5 text-sm font-bold">{g.nome}</h3>
            <ul className="divide-y divide-linha px-5">
              {g.opcoes.map((o) => (
                <li key={o.id} className="flex justify-between gap-3 py-2.5 text-sm">
                  <span>{o.nome}</span>
                  {o.preco > 0 && <span className="text-suave">+ {brl(o.preco)}</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="border-t border-linha bg-white px-5 py-4">
        {linkWhats ? (
          <a href={linkWhats(produto)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 font-bold text-white">
            <MessageCircle className="size-5" /> Pedir pelo WhatsApp
          </a>
        ) : (
          <p className="flex items-center justify-center gap-2 py-1 text-sm font-semibold text-suave"><Utensils className="size-4" /> Faça seu pedido com o atendente</p>
        )}
      </div>
    </>
  );
}

"use client";

import { RefreshCw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Contador, Folha } from "@/components/ui";
import { brl, descreverEscolhas } from "@/lib/formato";
import { type Preferencias, sugerir } from "@/lib/sugestao";
import type { Categoria, ItemCarrinho, Produto } from "@/lib/tipos";

const ORCAMENTOS = [50, 100, 150, 250, null] as const;

export function MontaPraMim({
  aberta, fechar, produtos, categorias, colocar,
}: { aberta: boolean; fechar: () => void; produtos: Produto[]; categorias: Categoria[]; colocar: (itens: ItemCarrinho[]) => void }) {
  const [pref, setPref] = useState<Preferencias>({
    pessoas: 2, orcamento: 100, vegetariano: false, semLactose: false, semPicante: false, bebida: true, sobremesa: false,
  });
  const [variar, setVariar] = useState(0);
  const r = useMemo(() => sugerir(produtos, categorias, pref, variar), [produtos, categorias, pref, variar]);
  const mudar = (p: Partial<Preferencias>) => { setPref((x) => ({ ...x, ...p })); setVariar(0); };

  const Chip = ({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button onClick={onClick} className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition ${ativo ? "border-cor bg-cor-suave text-cor" : "border-linha bg-white"}`}>
      {children}
    </button>
  );

  return (
    <Folha aberta={aberta} fechar={fechar} titulo="Monta pra mim">
      <div className="space-y-6 overflow-y-auto px-5 py-5">
        <p className="flex items-start gap-2 text-sm text-suave">
          <Sparkles className="text-cor mt-0.5 size-4 shrink-0" />
          Diga quantos são e quanto querem gastar. A gente monta o pedido e você ajusta o que quiser.
        </p>

        <div className="flex items-center justify-between">
          <span className="font-bold">Quantas pessoas?</span>
          <Contador valor={pref.pessoas} min={1} mudar={(v) => mudar({ pessoas: Math.min(v, 12) })} />
        </div>

        <div>
          <p className="mb-2 font-bold">Quanto querem gastar?</p>
          <div className="flex flex-wrap gap-2">
            {ORCAMENTOS.map((o) => (
              <Chip key={String(o)} ativo={pref.orcamento === o} onClick={() => mudar({ orcamento: o })}>
                {o == null ? "Sem limite" : `Até ${brl(o).replace(",00", "")}`}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 font-bold">Preferências</p>
          <div className="flex flex-wrap gap-2">
            <Chip ativo={pref.vegetariano} onClick={() => mudar({ vegetariano: !pref.vegetariano })}>🥬 Vegetariano</Chip>
            <Chip ativo={pref.semLactose} onClick={() => mudar({ semLactose: !pref.semLactose })}>🥛 Sem lactose</Chip>
            <Chip ativo={pref.semPicante} onClick={() => mudar({ semPicante: !pref.semPicante })}>🌶️ Sem picante</Chip>
            <Chip ativo={pref.bebida} onClick={() => mudar({ bebida: !pref.bebida })}>🥤 Com bebida</Chip>
            <Chip ativo={pref.sobremesa} onClick={() => mudar({ sobremesa: !pref.sobremesa })}>🍫 Com sobremesa</Chip>
          </div>
        </div>

        <div className="rounded-2xl border border-linha p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-bold">Sugestão</p>
            <button onClick={() => setVariar((v) => v + 1)} className="text-cor flex items-center gap-1.5 text-sm font-semibold">
              <RefreshCw className="size-4" /> Outra sugestão
            </button>
          </div>
          {r.itens.length === 0 ? (
            <p className="text-sm text-suave">Nada no cardápio combina com essas preferências agora.</p>
          ) : (
            <ul className="space-y-2.5">
              {r.itens.map((i) => (
                <li key={i.uid} className="flex justify-between gap-3 text-sm">
                  <span>
                    <b>{i.qtd}x</b> {i.nome}
                    {i.escolhas.length > 0 && <span className="block text-xs text-suave">{descreverEscolhas(i.escolhas)}</span>}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{brl(i.precoUnit * i.qtd)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex justify-between border-t border-linha pt-3 font-bold">
            <span>Total</span>
            <span>{brl(r.total)}</span>
          </div>
          {pref.pessoas > 1 && r.total > 0 && <p className="mt-1 text-right text-xs text-suave">≈ {brl(r.total / pref.pessoas)} por pessoa</p>}
          {!r.alimentaTodos && r.itens.length > 0 && <p className="mt-2 text-xs font-semibold text-amber-700">Não deu para servir todo mundo com essas escolhas.</p>}
          {r.estourou && <p className="mt-2 text-xs font-semibold text-amber-700">Passou um pouco do orçamento: é o mais perto que deu.</p>}
        </div>
      </div>
      <div className="border-t border-linha px-5 py-4">
        <button
          disabled={!r.itens.length}
          onClick={() => { colocar(r.itens); fechar(); }}
          className="bg-cor w-full rounded-2xl py-3.5 font-bold text-white disabled:opacity-40"
        >
          Colocar na sacola · {brl(r.total)}
        </button>
      </div>
    </Folha>
  );
}

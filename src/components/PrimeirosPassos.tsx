"use client";

import { Check, ChevronRight, ListChecks, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLoja } from "@/lib/store";

/** Marca que o dono já abriu a página do link e do QR (passo "divulgar"). */
export const marcarDivulgou = (slug: string) => localStorage.setItem(`fomi-divulgou-${slug}`, "1");

type Passo = { t: string; como: string; href: string; botao: string; feito: boolean };

/** Passo a passo para deixar o cardápio pronto; cada passo se marca sozinho quando está feito. */
export function PrimeirosPassos() {
  const { loja, produtos } = useLoja();
  const [escondido, setEscondido] = useState(true);
  const [divulgou, setDivulgou] = useState(false);
  useEffect(() => {
    setEscondido(localStorage.getItem(`fomi-passos-fora-${loja.slug}`) === "1");
    setDivulgou(localStorage.getItem(`fomi-divulgou-${loja.slug}`) === "1");
  }, [loja.slug]);
  const esconder = (v: boolean) => {
    localStorage.setItem(`fomi-passos-fora-${loja.slug}`, v ? "1" : "");
    setEscondido(v);
  };

  const comFoto = produtos.filter((p) => p.foto).length;
  const passos: Passo[] = [
    {
      t: "Coloque o nome e a logo da loja",
      como: "Em Personalizar, troque o nome, envie a logo e uma foto de capa, e escolha a cor. Confira na prévia do celular e clique em Salvar.",
      href: "/painel/personalizar", botao: "Personalizar",
      feito: !!loja.nome.trim() && loja.nome !== "Minha loja" && !!(loja.logo || loja.capa),
    },
    {
      t: "Coloque os pratos",
      como: "Em Importar, mande a planilha, o PDF ou cole o texto do cardápio que você já usa no WhatsApp. Você revisa antes de entrar. Ou crie as categorias aqui e adicione prato por prato.",
      href: "/painel/importar", botao: "Importar cardápio",
      feito: produtos.length > 0,
    },
    {
      t: "Coloque fotos nos pratos",
      como: "Prato com foto é o que mais as pessoas abrem. Clique no lápis de um prato e envie a foto, ou adicione várias de uma vez na hora de importar.",
      href: "/painel/cardapio", botao: "Ver pratos",
      feito: produtos.length > 0 && comFoto >= Math.ceil(produtos.length / 2),
    },
    {
      t: "Informe o horário e o WhatsApp",
      como: "Em Personalizar → Funcionamento, marque os dias e horários e ligue “Abrir e fechar sozinha”. Coloque também o WhatsApp e o endereço da loja.",
      href: "/painel/personalizar", botao: "Abrir Funcionamento",
      feito: !!loja.whatsapp && !!loja.horarios?.some(Boolean),
    },
    {
      t: "Divulgue o link e o QR code",
      como: "Copie o link para a bio do Instagram, o status e o Google. Imprima o QR code para as mesas, o balcão e a sacola de entrega.",
      href: "/painel/link", botao: "Pegar link e QR",
      feito: divulgou,
    },
  ];
  const feitos = passos.filter((p) => p.feito).length;
  const proximo = passos.find((p) => !p.feito);

  if (escondido)
    return (
      <button onClick={() => esconder(false)} className="flex items-center gap-2 text-sm font-semibold text-suave hover:text-tinta">
        <ListChecks className="size-4" /> Passo a passo ({feitos} de {passos.length})
      </button>
    );

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm" aria-label="Primeiros passos">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <h2 className="text-lg font-bold">{proximo ? "Passo a passo para deixar seu cardápio pronto" : "Seu cardápio está pronto 🎉"}</h2>
          <p className="text-sm text-suave">{feitos} de {passos.length} feitos. Cada passo se marca sozinho quando você termina.</p>
        </div>
        <button onClick={() => esconder(true)} aria-label="Esconder o passo a passo" className="grid size-8 place-items-center rounded-full text-suave hover:bg-fundo"><X className="size-4" /></button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-fundo">
        <div className="h-full rounded-full bg-green-600 transition-all" style={{ width: `${(feitos / passos.length) * 100}%` }} />
      </div>
      <ol className="mt-4 space-y-2">
        {passos.map((p, i) => {
          const atual = p === proximo;
          return (
            <li key={p.t} className={`rounded-2xl ${atual ? "bg-fundo p-4" : "px-4 py-1.5"}`}>
              <div className="flex items-center gap-3">
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${p.feito ? "bg-green-600 text-white" : atual ? "bg-tinta text-white" : "border-2 border-linha text-suave"}`}>
                  {p.feito ? <Check className="size-4" /> : i + 1}
                </span>
                <span className={`flex-1 font-semibold ${p.feito ? "text-suave line-through" : ""}`}>{p.t}</span>
                {!atual && !p.feito && <Link href={p.href} className="text-sm font-semibold text-suave hover:text-tinta">{p.botao}</Link>}
              </div>
              {atual && (
                <div className="mt-2 pl-10">
                  <p className="text-sm text-suave">{p.como}</p>
                  <Link href={p.href} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-tinta px-4 py-2 text-sm font-bold text-white">
                    {p.botao} <ChevronRight className="size-4" />
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

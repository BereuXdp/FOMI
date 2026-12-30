"use client";

import { ArrowUpRight, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { corDaLetra, linkAnuncio, type Anuncio, type Onde } from "@/lib/anuncios";
import type { Loja } from "@/lib/tipos";

/** Propagandas no ar. Sem conexão ou sem nenhuma cadastrada, não aparece nada. */
function useAnuncios(onde: "cardapio" | "painel", ligado = true) {
  const [lista, setLista] = useState<Anuncio[]>([]);
  useEffect(() => {
    if (ligado) api<Anuncio[]>(`/api/anuncios?onde=${onde}`).then(setLista, () => {});
  }, [onde, ligado]);
  return lista;
}

/** Uma propaganda por visita, sorteada entre as que estão no ar no cardápio. */
export function useAnuncioCardapio(ligado: boolean) {
  const lista = useAnuncios("cardapio", ligado);
  const [sorte] = useState(Math.random);
  return ligado ? lista[Math.floor(sorte * lista.length)] : undefined;
}

function Marca({ a }: { a: Anuncio }) {
  return a.logo
    ? <img src={a.logo} alt={a.nome} className="h-7 w-auto max-w-32 object-contain" />
    : <span className="truncate text-base font-extrabold">{a.nome}</span>;
}

/** O desenho da propaganda, usado no cardápio e na prévia do Admin. */
export function ArteAnuncio({ a }: { a: Anuncio }) {
  const botao = (
    <span className="absolute bottom-3 right-3 flex max-w-[55%] items-center gap-1 rounded-full bg-[#fff] py-2 pl-4 pr-3 text-sm font-bold text-[#1a1a1a] shadow-lg">
      <span className="truncate">{a.botao || "Saiba mais"}</span> <ChevronRight className="size-4 flex-none" />
    </span>
  );
  if (a.foto)
    return (
      <span className="relative block aspect-[2/1] w-full">
        <img src={a.foto} alt={`${a.nome}: ${a.titulo}`} className="size-full object-cover" />
        <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-[#fff]">Publicidade</span>
        {botao}
      </span>
    );
  return (
    <span className="relative flex aspect-[2/1] w-full flex-col px-5 pt-4 text-left" style={{ background: a.cor, color: corDaLetra(a.cor) }}>
      <span className="flex items-center justify-between gap-3"><Marca a={a} /><span className="text-[11px] font-semibold opacity-80">Publicidade</span></span>
      <b className="mt-3 line-clamp-3 max-w-[22ch] text-balance text-lg leading-tight">{a.titulo}</b>
      {botao}
    </span>
  );
}

export function AnuncioCardapio({ a, loja, onde, className = "" }: { a: Anuncio; loja: Loja; onde: Onde; className?: string }) {
  return (
    <a href={linkAnuncio(a, onde, loja.slug)} target="_blank" rel="nofollow sponsored noopener" className={`block w-full flex-none snap-center overflow-hidden ${className}`}>
      <ArteAnuncio a={a} />
    </a>
  );
}

/** No painel, para o dono do restaurante. */
export function AnunciosPainel({ slug }: { slug: string }) {
  const lista = useAnuncios("painel");
  if (!lista.length) return null;
  return (
    <section>
      <h2 className="text-xl font-extrabold">Mais para o seu restaurante</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {lista.map((a) => {
          // a arte já traz a marca e o título; embaixo dela ficam só a explicação e o botão
          const cor = a.foto ? "" : corDaLetra(a.cor);
          return (
            <div key={a.id} className={`flex flex-col items-start overflow-hidden rounded-3xl ${a.foto ? "border border-linha bg-white" : ""}`} style={a.foto ? undefined : { background: a.cor, color: cor }}>
              {a.foto && <img src={a.foto} alt={`${a.nome}: ${a.titulo}`} className="aspect-[2/1] w-full object-cover" />}
              <div className="flex flex-1 flex-col items-start p-5">
                {!a.foto && <><Marca a={a} /><b className="mb-1.5 mt-4 text-xl leading-tight">{a.titulo}</b></>}
                {a.texto && <p className="max-w-[46ch] text-sm">{a.texto}</p>}
                <a href={linkAnuncio(a, "painel", slug)} target="_blank" rel="noopener" className="mt-auto" >
                  <span className={`flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold ${a.texto || !a.foto ? "mt-5" : ""} ${a.foto ? "bg-tinta text-white" : ""}`} style={a.foto ? undefined : { background: cor, color: corDaLetra(cor) }}>
                    {a.botao || "Saiba mais"} <ArrowUpRight className="size-4" />
                  </span>
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

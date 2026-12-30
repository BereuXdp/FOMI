import Link from "next/link";
import { FomiLogo } from "@/components/Logo";
import { Comida } from "./Pecas";
import { MARCA } from "@/lib/marca";

const LINKS = [
  { href: "#temas", t: "Temas" },
  { href: "#recursos", t: "Recursos" },
  { href: "#precos", t: "Preços" },
  { href: "#duvidas", t: "Dúvidas" },
  { href: "/entrar", t: "Entrar" },
];

/** Rodapé compacto: chamada final numa faixa e, embaixo, logo, links e créditos. */
export function Rodape() {
  return (
    <footer className="relative mt-24 bg-[#171717] text-white">
      <div aria-hidden className="lateral pointer-events-none absolute inset-x-0 bottom-full -mb-9 flex justify-end sm:-mb-12">
        {(["refri", "burger", "batata"] as const).map((c) => <Comida key={c} nome={c} className="-ml-4 w-24 sm:w-36" />)}
      </div>
      <div className="lateral">
        <div className="flex flex-col gap-6 pb-12 pt-16 md:flex-row md:items-center md:justify-between">
          <p className="font-display text-3xl leading-tight sm:text-4xl">Seu cardápio no ar hoje</p>
          <Link href="/entrar?modo=criar" className="botao-fomi botao-primario self-start md:self-auto">Criar meu cardápio grátis</Link>
        </div>
        <div className="flex flex-col gap-6 border-t border-white/15 py-8 md:flex-row md:items-center md:justify-between">
          <Link href="/" aria-label={MARCA.nome} className="self-start"><FomiLogo tamanho={28} /></Link>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-7 gap-y-3 ">
            {LINKS.map((l) => <Link key={l.t} href={l.href} className="hover:underline">{l.t}</Link>)}
          </nav>
        </div>
        <div className="flex flex-col gap-4 pb-8 text-[15px] text-white/70 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {MARCA.nome}. Todos os direitos reservados. Fotos: Unsplash.</p>
          <a href={MARCA.siteEmpresa} target="_blank" rel="noopener" className="flex items-center gap-2.5 hover:text-white">
            Um produto
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/devmais-claro.svg" alt={MARCA.empresa} width={78} height={20} className="h-5 w-auto" />
          </a>
        </div>
      </div>
    </footer>
  );
}

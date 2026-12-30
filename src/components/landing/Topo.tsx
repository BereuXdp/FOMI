import Link from "next/link";
import { FomiLogo } from "@/components/Logo";
import { MARCA } from "@/lib/marca";

const LINKS = [["#importar", "Como funciona"], ["#temas", "Temas"], ["#recursos", "Recursos"], ["#precos", "Preços"], ["#duvidas", "Dúvidas"]];

export function Topo() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-black/10 bg-fundo">
      <nav aria-label="Principal" className="lateral grid h-[4.25rem] grid-cols-[1fr_auto] items-center lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label={MARCA.nome} className="justify-self-start"><FomiLogo tamanho={30} /></Link>
        <div className="hidden gap-8 lg:flex">
          {LINKS.map(([h, t]) => <a key={h} href={h} className="transition-colors hover:text-pimenta">{t}</a>)}
        </div>
        <div className="flex items-center gap-1 justify-self-end sm:gap-3">
          <Link href="/entrar" className="px-3 py-2 transition-colors hover:text-pimenta">Entrar</Link>
          <Link href="/entrar?modo=criar" className="botao-fomi botao-linha">Criar grátis</Link>
        </div>
      </nav>
    </header>
  );
}

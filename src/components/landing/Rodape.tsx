import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Revelar } from "@/components/landing/Movimento";
import { FomiNome, FomiSimbolo } from "@/components/Logo";
import { MARCA } from "@/lib/marca";

const TOMATE = "#FF5B35";
const NOME = "url(/marca/fomi-nome.png) center bottom / contain no-repeat";

const LINKS = [
  { href: "#grupo", t: "Pedido em grupo" },
  { href: "#recursos", t: "Recursos" },
  { href: "#precos", t: "Preços" },
  { href: "#duvidas", t: "Dúvidas" },
  { href: "/entrar", t: "Entrar" },
  { href: "/entrar?modo=criar", t: "Criar conta grátis" },
];

/** Rodapé: nome gigante encaixado na faixa laranja, chamada e barra escura com links. */
export function Rodape() {
  return (
    <footer className="mt-24">
      {/* nome gigante inteiro, apoiado em cima da faixa laranja */}
      <div className="pb-6 sm:pb-8">
        <Revelar className="mx-auto flex justify-center px-5">
          <span
            role="img"
            aria-label={MARCA.nome}
            className="block w-[min(78vw,760px)]"
            style={{ aspectRatio: "679 / 261", background: TOMATE, mask: NOME, WebkitMask: NOME }}
          />
        </Revelar>
      </div>

      {/* faixa laranja com a chamada */}
      <div className="px-5 pb-16 pt-6 text-center text-white" style={{ background: TOMATE }}>
        <Revelar className="mx-auto flex max-w-xl flex-col items-center">
          <FomiSimbolo altura={44} className="text-white" />
          <p className="font-display mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">O cardápio que a mesa inteira pede junto.</p>
          <p className="font-display mt-2 text-xl text-white/90">Monta, personaliza e põe no ar hoje.</p>
          <Link
            href="/entrar?modo=criar"
            className="botao-fomi botao-branco mt-7"
          >
            Criar meu cardápio grátis <ChevronRight className="size-4" />
          </Link>
        </Revelar>
      </div>

      {/* barra escura */}
      <div className="bg-[#141312] px-5 pb-8 pt-10 text-[#f4efe6]">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-white/10 pb-6">
            <Link href="/" aria-label={MARCA.nome} className="flex items-center gap-2 text-[#f4efe6]">
              <FomiSimbolo altura={28} />
              <FomiNome altura={22} />
            </Link>
            <a href={MARCA.siteEmpresa} target="_blank" rel="noopener" className="flex items-center gap-2.5 text-sm text-white/60 transition-opacity hover:opacity-80">
              Um produto
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marca/devmais-claro.svg" alt={MARCA.empresa} width={78} height={20} className="h-5 w-auto" />
            </a>
          </div>

          <nav aria-label="Rodapé" className="flex flex-wrap justify-center gap-x-8 gap-y-3 py-6 text-sm text-white/70 sm:justify-between">
            {LINKS.map((l) =>
              l.href.startsWith("/") ? (
                <Link key={l.t} href={l.href} className="hover:text-white">{l.t}</Link>
              ) : (
                <a key={l.t} href={l.href} className="hover:text-white">{l.t}</a>
              ),
            )}
          </nav>

          <div className="flex flex-col items-center gap-1 text-center text-xs text-white/45">
            <p>{MARCA.nome} é um produto {MARCA.empresa} · <a href={MARCA.siteEmpresa} target="_blank" rel="noopener" className="underline hover:text-white/70">devmais.com</a></p>
            <p>© {new Date().getFullYear()} {MARCA.nome} · Todos os direitos reservados · Fotos: Unsplash</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

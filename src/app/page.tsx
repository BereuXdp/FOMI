import { ChevronDown } from "lucide-react";
import { Capitulos } from "@/components/landing/Capitulos";
import { Hero } from "@/components/landing/Hero";
import { Revelar, Titulo } from "@/components/landing/Movimento";
import { Precos } from "@/components/landing/Precos";
import { Recursos } from "@/components/landing/Recursos";
import { Rodape } from "@/components/landing/Rodape";
import { Topo } from "@/components/landing/Topo";
import { VoltarTopo } from "@/components/landing/VoltarTopo";
import { LOJA_DEMO } from "@/lib/demo";

const PERGUNTAS = [
  { p: "É grátis mesmo?", r: "Sim. O plano Grátis não tem prazo e não pede cartão. Você publica o cardápio, gera o link e o QR code, e o cliente vê pratos, fotos e preços pelo celular." },
  { p: "Meu cliente precisa baixar aplicativo?", r: "Não. O cardápio abre no navegador do celular, pelo link ou pelo QR code." },
  { p: "Já tenho meu cardápio em PDF. Preciso digitar tudo?", r: "Não. Mande o PDF, a planilha, o Word ou cole o texto que você já usa no WhatsApp. O sistema separa categorias, pratos e preços, e você só confere antes de publicar. As fotos sobem todas de uma vez." },
  { p: "Posso ter mais de um cardápio?", r: "Pode. São até 10 por conta, para filiais, eventos ou uma carta de bebidas, cada um com o seu link, QR code e tema." },
  { p: "Dá para receber pedidos pelo cardápio?", r: "Ainda não. Os pedidos chegam com o Pro, que está quase pronto. Por enquanto o cardápio é para consulta e o pedido é feito com o atendente." },
  { p: "Vocês cobram comissão por pedido?", r: "Não. Quando o Pro chegar, ele será uma mensalidade fixa, e nenhum pedido paga comissão." },
  { p: "Funciona junto com o iFood?", r: "Vai funcionar no Pro: abrir e fechar a loja junto e conectar outros sistemas. Se o seu cardápio está no iFood, copie o texto de lá e cole na importação." },
];

const TITULO = "titulo-gigante text-[clamp(2.5rem,5vw,5rem)]";

export default function Inicio() {
  return (
    <div className="visual-marca overflow-x-clip">
      <Topo />
      <Hero exemplo={`/loja/${LOJA_DEMO.slug}`} />
      <Capitulos />

      <section id="recursos" className="lateral scroll-mt-10 py-20 lg:py-28">
        <Titulo texto="Cardápio completo no plano grátis" className={`${TITULO} max-w-[14ch]`} />
        <Recursos />
      </section>

      <section id="precos" className="lateral scroll-mt-10 py-20 text-center lg:py-28">
        <Titulo texto="Preço simples, sem comissão" className={TITULO} />
        <p className="mx-auto mb-10 mt-5 max-w-md text-lg text-suave">Comece grátis hoje. O Pro, com pedidos pelo cardápio, chega em breve.</p>
        <Revelar><Precos /></Revelar>
      </section>

      <section id="duvidas" className="scroll-mt-10 px-5 py-20 lg:py-28">
        <div className="mx-auto max-w-[820px]">
          <Titulo texto="Dúvidas" className={`${TITULO} text-center`} />
          <div className="mt-10">
            {PERGUNTAS.map(({ p, r }) => (
              <details key={p} className="group border-b border-tinta">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg [&::-webkit-details-marker]:hidden">
                  {p}<ChevronDown aria-hidden className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-180" strokeWidth={1.5} />
                </summary>
                <p className="max-w-2xl pb-6 text-suave">{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Rodape />
      <VoltarTopo />
    </div>
  );
}

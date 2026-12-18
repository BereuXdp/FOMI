import { ArrowRight, ArrowUpRight, Bike, Check, Clock, Eye, FileDown, Layers, Palette, Plug, QrCode, Sparkles, Tag, Users } from "lucide-react";
import Link from "next/link";
import { BarraProgresso, Contador, FaixaVelocidade, Inclinar, Mover, Revelar, TituloPalavras } from "@/components/landing/Movimento";
import { ComoFunciona } from "@/components/landing/Pilha";
import { Precos } from "@/components/landing/Precos";
import { Rodape } from "@/components/landing/Rodape";
import { VoltarTopo } from "@/components/landing/VoltarTopo";
import { LOJA_DEMO, PRODUTOS_DEMO } from "@/lib/demo";
import { Faisca, FomiLogo } from "@/components/Logo";
import { MARCA } from "@/lib/marca";

/* Fotos do Unsplash (licença livre) */
const foto = (id: string, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;
const FOTOS = {
  mesa: "photo-1576867757603-05b134ebc379", // mesa cheia vista de cima
  pizza: "photo-1606066889831-35faf6fa6ff6", // amigos dividindo pizza
  burger: "photo-1607013251379-e6eecfffe234", // hambúrguer no escuro
  cozinha: "photo-1622021142947-da7dedc7c39a", // cozinha
  moto: "photo-1617347454431-f49d7ff5c3b1", // entrega à noite
};

const TOMATE = "#D9342B";

const FAIXA = ["Cardápio grátis", "Link e QR code", "Importa PDF e planilha", "Tema Gourmet ou Delivery", "Abre e fecha sozinho", "Exporta em PDF", "Sem comissão"];

const PERGUNTAS = [
  { p: "É grátis mesmo?", r: "Sim. O plano Grátis não tem prazo e não pede cartão. Você publica o cardápio, gera o link e o QR code, e o cliente vê pratos, fotos e preços pelo celular." },
  { p: "Meu cliente precisa baixar aplicativo?", r: "Não. O cardápio abre no navegador do celular, pelo link ou pelo QR code." },
  { p: "Já tenho meu cardápio em PDF. Preciso digitar tudo?", r: "Não. Mande o PDF, a planilha, o Word ou cole o texto que você já usa no WhatsApp. O sistema separa categorias, pratos e preços, e você só confere antes de publicar. As fotos sobem todas de uma vez." },
  { p: "Posso ter mais de um cardápio?", r: "Pode. São até 10 por conta, para filiais, eventos ou uma carta de bebidas, cada um com o seu link, QR code e tema." },
  { p: "Dá para receber pedidos pelo cardápio?", r: "Ainda não. Os pedidos chegam com o Pro, que está quase pronto. Por enquanto o cardápio é para consulta e o pedido é feito com o atendente." },
  { p: "Vocês cobram comissão por pedido?", r: "Não. Quando o Pro chegar, ele será uma mensalidade fixa, e nenhum pedido paga comissão." },
  { p: "Funciona junto com o iFood?", r: "Vai funcionar no Pro: abrir e fechar a loja junto e conectar outros sistemas. Se o seu cardápio está no iFood, copie o texto de lá e cole na importação." },
];

function Botao({ href, children, escuro }: { href: string; children: React.ReactNode; escuro?: boolean }) {
  return (
    <Link href={href} className={`botao-fomi ${escuro ? "botao-tinta" : "botao-tomate"}`}>
      {children}
    </Link>
  );
}

export default function Inicio() {
  const [p1, p2, p3] = PRODUTOS_DEMO;
  return (
    <div className="visual-marca overflow-x-clip">
      <BarraProgresso />
      {/* Topo */}
      <header className="sticky top-0 z-40 bg-fundo/85 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center gap-8 px-5 py-4">
          <Link href="/" aria-label={MARCA.nome}>
            <FomiLogo tamanho={34} />
          </Link>
          <div className="hidden gap-7 text-sm font-semibold md:flex">
            <a href="#temas" className="hover:opacity-60">Temas</a>
            <a href="#recursos" className="hover:opacity-60">Recursos</a>
            <a href="#precos" className="hover:opacity-60">Preços</a>
            <a href="#duvidas" className="hover:opacity-60">Dúvidas</a>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/entrar" className="hidden rounded-full px-4 py-2 text-sm font-bold sm:block">Entrar</Link>
            <Link href="/entrar?modo=criar" className="botao-fomi botao-tomate !px-4 !py-2 !text-sm">Criar grátis</Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-5 pt-10 lg:pt-16">
        <h1 className="titulo-gigante text-[17vw] sm:text-[13vw] lg:text-[168px]">
          O cardápio<br />
          que dá <span className="relative inline-block" style={{ color: TOMATE }}>fome<Faisca className="absolute -right-[0.42em] -top-[0.02em] w-[0.34em] text-tinta" /></span>
        </h1>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <p className="max-w-xl text-lg leading-relaxed text-suave sm:text-xl">
            Cardápio digital grátis, com link e QR code. Importe o cardápio que você já tem, deixe com a cara do restaurante e veja quais pratos chamam mais atenção. <b className="text-tinta">Sem cartão e sem prazo.</b>
          </p>
          <div className="flex flex-wrap gap-3">
            <Botao href="/entrar?modo=criar">Criar meu cardápio grátis <ArrowRight className="size-4" /></Botao>
            <Link href={`/loja/${LOJA_DEMO.slug}`} className="botao-fomi botao-branco">
              Ver exemplo <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>

        {/* Foto + celular */}
        <div className="relative mt-12">
          <div className="traco sombra overflow-hidden rounded-[32px]">
            <Mover scale={[1, 1.18]} offset={["start start", "end start"]}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto(FOTOS.mesa, 2000)} alt="Amigos dividindo vários pratos numa mesa" className="h-[340px] w-full object-cover sm:h-[520px]" />
            </Mover>
          </div>
          <div className="pointer-events-none absolute inset-[3px] rounded-[29px] bg-gradient-to-t from-black/35 via-transparent to-transparent" />
          <Inclinar className="absolute bottom-7 left-7 hidden md:block">
            <div className="traco sombra-sm max-w-xs -rotate-2 rounded-3xl bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-suave"><Eye className="size-3.5" /> Mais vistos hoje</p>
              {[[p2.nome, 84], [p1.nome, 61], [p3.nome, 37]].map(([n, v]) => (
                <p key={n as string} className="mt-2 flex items-center gap-2 text-sm font-semibold">
                  <span className="truncate">{n as string}</span>
                  <span className="ml-auto tabular-nums text-suave"><Contador ate={v as number} /></span>
                </p>
              ))}
            </div>
          </Inclinar>
        </div>
      </section>

      {/* Faixa correndo */}
      <section aria-label="Destaques" className="mt-28 overflow-hidden border-y-2 border-tinta py-4" style={{ background: TOMATE }}>
        <FaixaVelocidade itens={FAIXA} />
      </section>

      {/* Como funciona: cartões empilhados */}
      <ComoFunciona />

      {/* Temas */}
      <section id="temas" className="mx-auto grid max-w-7xl scroll-mt-20 items-center gap-12 px-5 py-24 lg:grid-cols-2 lg:py-32">
        <Revelar efeito="esquerda" className="relative">
          <div className="traco sombra overflow-hidden rounded-[32px]">
            <Mover y={[-50, 50]} scale={[1.18, 1.18]}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto(FOTOS.pizza, 1200)} alt="Amigos pegando pizza e frango na mesma mesa" className="aspect-[4/5] w-full object-cover" />
            </Mover>
          </div>
          <Mover y={[70, -70]} className="absolute -right-3 top-8 sm:-right-6">
            <Inclinar>
              <div className="traco sombra-sm rotate-3 rounded-2xl bg-white px-4 py-3">
                <p className="text-xs text-suave">Tema Gourmet</p>
                <p className="flex items-baseline gap-2 font-bold">Calabresa <span className="mb-1 w-10 border-b-2 border-dotted border-tinta/30" /> 49,00</p>
              </div>
            </Inclinar>
          </Mover>
        </Revelar>
        <div>
          <Revelar>
            <p className="text-sm font-bold uppercase tracking-widest" style={{ color: TOMATE }}>Do bistrô à lanchonete</p>
          </Revelar>
          <TituloPalavras texto="Um cardápio com a cara do seu restaurante." className="font-display mt-3 text-5xl font-extrabold leading-[0.95] sm:text-6xl" />
          <ol className="mt-10 space-y-7">
            {[
              ["Gourmet ou Delivery", "Gourmet tem letras finas, preços pontilhados e uma foto por seção. Delivery tem fotos grandes dos pratos."],
              ["Suas cores, sua fonte, sua logo", "Paletas prontas ou as suas cores, a fonte do restaurante e a imagem de fundo do topo."],
              ["Vários cardápios na mesma conta", "Filiais, eventos ou a carta de bebidas, cada um com o seu link, QR code e tema."],
            ].map(([t, d], i) => (
              <Revelar como="li" key={t} efeito="direita" atraso={0.1 + i * 0.08} className="flex gap-5">
                <span className="font-display traco sombra-sm grid size-12 shrink-0 place-items-center rounded-full text-xl text-white" style={{ background: TOMATE }}>{i + 1}</span>
                <div><p className="text-xl font-bold">{t}</p><p className="mt-1 text-suave">{d}</p></div>
              </Revelar>
            ))}
          </ol>
        </div>
      </section>

      {/* Importar: cardápio impresso anotado */}
      <section className="border-y-[3px] border-tinta text-white" style={{ background: TOMATE }}>
        <div className="mx-auto max-w-7xl px-5 py-24 lg:py-32">
          <Revelar efeito="zoom" className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <h2 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-6xl">
              Traga o cardápio que você já tem.
              <span className="block text-tinta">Do jeito que ele estiver.</span>
            </h2>
            <div>
              <p className="text-lg text-white/90">Mande o arquivo que você já usa. O sistema lê o cardápio do jeito que um garçom leria.</p>
              <p className="font-display mt-5 border-t-2 border-white/40 pt-4 text-xl">
                PDF, Excel, CSV, Word ou o texto do WhatsApp.
              </p>
            </div>
          </Revelar>

          <div className="mt-16 grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
            {/* Folha do cardápio */}
            <Mover y={[50, -50]}>
              <div className="traco sombra -rotate-1 rounded-[28px] bg-white p-3 text-tinta">
                <div className="rounded-[20px] border-2 border-dashed border-tinta/25 px-6 py-10 sm:px-12">
                  <p className="text-center text-[11px] font-semibold uppercase tracking-[0.35em] text-suave">Brasa &amp; Pão</p>
                  <p className="font-display mt-1 text-center text-6xl sm:text-7xl">Cardápio</p>

                  {[
                    { cat: "Lanches", n: 1, itens: [["Clássico na Brasa", "32,90"], ["Bacon Duplo", "42,90"]] },
                    { cat: "Pizzas", itens: [["Calabresa", "P 39 · M 49 · G 59", 2]] },
                    { cat: "Bebidas", itens: [["Coca-Cola 2L", "14,00", 3]] },
                  ].map(({ cat, n, itens }) => (
                    <div key={cat} className="mt-8">
                      <div className="flex items-center gap-3">
                        <span className="h-0.5 flex-1 rounded-full bg-tinta/20" />
                        <span className="font-display flex items-center gap-2 text-sm uppercase tracking-[0.2em]">
                          {cat} {n && <Marca n={n} />}
                        </span>
                        <span className="h-0.5 flex-1 rounded-full bg-tinta/20" />
                      </div>
                      {itens.map(([nome, preco, m]) => (
                        <p key={nome as string} className="mt-3 flex items-baseline gap-2 text-lg font-semibold sm:text-xl">
                          <span>{nome}</span>
                          <span className="mb-1.5 flex-1 border-b-2 border-dotted border-tinta/30" />
                          <span className="tabular-nums">{preco}</span>
                          {m && <Marca n={m as number} />}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </Mover>

            {/* Anotações */}
            <ol>
              {[
                ["Títulos viram categorias", "Lanches, Pizzas e Bebidas já chegam separados, na ordem do seu cardápio."],
                ["Tamanhos viram opções", "P, M e G aparecem para o cliente escolher, cada um com o seu preço."],
                ["Preços entram sozinhos", "Com vírgula, com ponto, com R$ ou sem nada."],
              ].map(([t, d], i) => (
                <Revelar como="li" key={t} efeito="virar" atraso={0.1 + i * 0.1} className="flex gap-5 border-t-2 border-white/30 py-6">
                  <span className="font-display traco grid size-10 shrink-0 place-items-center rounded-full bg-white text-lg text-tinta">{i + 1}</span>
                  <div>
                    <p className="font-display text-2xl sm:text-3xl">{t}</p>
                    <p className="mt-1 text-white/85">{d}</p>
                  </div>
                </Revelar>
              ))}
              <Revelar como="li" atraso={0.4} className="font-display border-t-2 border-white/30 pt-6 text-xl">
                Depois é só conferir, subir as fotos de uma vez e publicar.
              </Revelar>
            </ol>
          </div>
        </div>
      </section>

      {/* Recursos em blocos */}
      <section id="recursos" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 lg:py-32">
        <TituloPalavras texto="Cardápio completo. No plano grátis." className="font-display max-w-3xl text-5xl font-extrabold leading-[0.95] sm:text-6xl" />
        <div className="mt-12 grid gap-4 md:grid-cols-3 md:grid-rows-2">
          <Revelar efeito="zoom" className="traco sombra relative overflow-hidden rounded-[32px] md:col-span-2 md:row-span-2">
            <Mover y={[-40, 40]} scale={[1.15, 1.15]} className="h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto(FOTOS.cozinha, 1400)} alt="Cozinheiro preparando pratos" className="h-full min-h-[360px] w-full object-cover" />
            </Mover>
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-0 p-7 text-white">
              <p className="font-display text-3xl font-extrabold">Saiba o que dá mais fome</p>
              <p className="mt-1 max-w-md text-white/80">Quantas pessoas abriram o cardápio, os pratos mais vistos, os que ninguém abriu e os horários de pico.</p>
            </div>
            <div className="absolute right-5 top-5">
              <Inclinar>
                <div className="traco sombra-sm rotate-2 rounded-2xl bg-white p-3 text-tinta">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-suave"><Users className="size-3.5" /> Hoje</p>
                  <p className="text-sm font-bold"><Contador ate={128} /> pessoas abriram</p>
                </div>
              </Inclinar>
            </div>
          </Revelar>
          {[
            [QrCode, "Link e QR code", "Escolha o final do link, baixe e imprima o QR code."],
            [Palette, "A cara da sua marca", "Cores, logo, capa, a sua fonte e dois temas."],
          ].map(([I, t, d], i) => {
            const Icone = I as typeof QrCode;
            return (
              <Revelar key={t as string} efeito="direita" atraso={0.1 + i * 0.08}>
                <Inclinar className="traco sombra flex h-full flex-col justify-between rounded-[32px] bg-white p-7">
                  <span className="traco grid size-14 place-items-center rounded-2xl text-white" style={{ background: TOMATE }}><Icone className="size-7" /></span>
                  <div className="mt-10"><p className="font-display text-2xl font-extrabold">{t as string}</p><p className="mt-1 text-suave">{d as string}</p></div>
                </Inclinar>
              </Revelar>
            );
          })}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            [Clock, "Abre e fecha sozinho", "Horário por dia e promoções com hora marcada, que somem quando acabam."],
            [FileDown, "Cardápio em PDF", "Exporte com as suas cores e o QR code, pronto para imprimir."],
            [Sparkles, "Assistente", "Tira as dúvidas do cliente e recomenda pratos fazendo perguntas."],
            [Tag, "Etiquetas com ícone", "Alérgenos, vegano, picante ou as etiquetas da sua loja."],
            [Layers, "Organize arrastando", "Mude pratos e categorias de lugar e veja a prévia do celular na hora."],
            [Check, "Pratos em tela cheia", "O cliente desliza pelos pratos como no Instagram."],
          ].map(([I, t, d], i) => {
            const Icone = I as typeof QrCode;
            return (
              <Revelar key={t as string} efeito="virar" atraso={(i % 3) * 0.08}>
                <Inclinar className="traco sombra-sm h-full rounded-[32px] bg-white p-7">
                  <span className="traco grid size-12 place-items-center rounded-2xl bg-[#FBDAD6]"><Icone className="size-6" /></span>
                  <p className="font-display mt-6 text-2xl font-extrabold">{t as string}</p><p className="mt-1 text-suave">{d as string}</p>
                </Inclinar>
              </Revelar>
            );
          })}
        </div>
      </section>

      {/* Pro */}
      <section className="relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Mover y={[-80, 80]} scale={[1.2, 1.2]} className="absolute inset-0">
          <img src={foto(FOTOS.moto, 2000)} alt="" className="h-full w-full object-cover" />
        </Mover>
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/30" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-24 text-white lg:grid-cols-2 lg:py-32">
          <Revelar>
            <span className="font-display rounded-full border-2 border-white px-3 py-1 text-sm" style={{ background: TOMATE }}>Pro · em breve</span>
            <h2 className="font-display mt-5 text-5xl font-extrabold leading-[0.95] sm:text-6xl">Pedidos sem comissão. Já já.</h2>
            <p className="mt-5 max-w-md text-lg text-white/75">Estamos terminando o Pro: o cliente pede pelo cardápio, a mesa inteira pede junto e a conta chega dividida. Mensalidade fixa, sem comissão.</p>
            <div className="mt-8"><Botao href="#precos">Quero ser avisado <ArrowRight className="size-4" /></Botao></div>
          </Revelar>
          <div className="grid gap-3 self-end sm:grid-cols-2">
            {[
              [Check, "Pedidos pelo cardápio", "Sacola, delivery, retirada ou mesa, sem comissão."],
              [Users, "Pedido em grupo", "Cada um escolhe no seu celular e a conta chega dividida."],
              [Bike, "Entregas no mapa", "Veja o motoboy e deixe o cliente acompanhar a entrega chegando."],
                            [Plug, "iFood, webhook e API", "Fecha a loja aqui e no iFood junto e conecta outros sistemas."],
            ].map(([I, t, d], i) => {
              const Icone = I as typeof Bike;
              return (
                <Revelar key={t as string} efeito="zoom" atraso={i * 0.08} className="rounded-3xl border-2 border-white/25 bg-white/10 p-5 backdrop-blur-md">
                  <Icone className="size-6" style={{ color: TOMATE }} />
                  <p className="font-display mt-3 text-xl">{t as string}</p><p className="text-sm text-white/75">{d as string}</p>
                </Revelar>
              );
            })}
          </div>
        </div>
      </section>

      {/* Preços */}
      <section id="precos" className="scroll-mt-20 border-y-[3px] border-tinta bg-[#EAE2D3] px-5 py-24 lg:py-32">
        <Revelar>
          <h2 className="font-display text-center text-5xl font-extrabold leading-[0.95] sm:text-6xl">Preço simples.<br />Sem comissão.</h2>
          <p className="mx-auto mb-10 mt-4 max-w-md text-center text-lg text-suave">Comece grátis hoje. O Pro chega em breve, com mensalidade fixa.</p>
        </Revelar>
        <Revelar atraso={0.1}><Precos /></Revelar>
      </section>

      {/* Dúvidas */}
      <section id="duvidas" className="mx-auto grid max-w-7xl scroll-mt-20 gap-10 px-5 py-24 lg:grid-cols-[0.8fr_1.2fr] lg:py-32">
        <TituloPalavras texto="Dúvidas" className="font-display text-5xl font-extrabold leading-[0.95] sm:text-6xl" />
        <Revelar atraso={0.1} className="divide-y-2 divide-tinta border-y-2 border-tinta">
          {PERGUNTAS.map(({ p, r }) => (
            <details key={p} className="group py-5">
              <summary className="font-display flex cursor-pointer list-none items-center justify-between gap-4 text-xl">
                {p}<span className="traco grid size-9 shrink-0 place-items-center rounded-full bg-white text-xl transition-transform duration-200 group-open:rotate-45 group-open:bg-[#D9342B] group-open:text-white">+</span>
              </summary>
              <p className="mt-3 max-w-2xl text-suave">{r}</p>
            </details>
          ))}
        </Revelar>
      </section>

      {/* Chamada final */}
      <section className="px-5 pb-6">
        <div className="traco sombra relative mx-auto max-w-7xl overflow-hidden rounded-[40px] bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Mover scale={[1.3, 1]} offset={["start end", "end end"]} className="absolute inset-0 md:left-1/3 md:w-2/3">
            <img src={foto(FOTOS.burger, 1800)} alt="" className="h-full w-full object-cover opacity-70" />
          </Mover>
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
          <Revelar className="relative px-8 py-20 text-white sm:px-14 sm:py-28">
            <h2 className="titulo-gigante max-w-2xl text-6xl sm:text-8xl">Seu cardápio no ar <span className="relative inline-block" style={{ color: TOMATE }}>hoje<Faisca className="absolute -right-[0.42em] -top-[0.02em] w-[0.34em] text-white" /></span></h2>
            <p className="mt-5 text-lg text-white/75">Grátis e sem cartão. Pronto em minutos.</p>
            <div className="mt-8"><Botao href="/entrar?modo=criar">Criar meu cardápio grátis <ArrowRight className="size-4" /></Botao></div>
          </Revelar>
        </div>
      </section>

      <Rodape />
      <VoltarTopo />
    </div>
  );
}

/** Número de anotação no cardápio impresso. */
function Marca({ n }: { n: number }) {
  return (
    <span className="grid size-5 shrink-0 place-items-center rounded-full font-sans text-[10px] font-bold not-italic text-tinta" style={{ background: TOMATE }}>
      {n}
    </span>
  );
}

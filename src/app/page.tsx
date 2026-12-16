import { ArrowRight, ArrowUpRight, BarChart3, Bike, Check, Heart, Palette, Plug, QrCode, Sparkles } from "lucide-react";
import Link from "next/link";
import { BarraProgresso, FaixaVelocidade, Mover, Revelar } from "@/components/landing/Movimento";
import { Precos } from "@/components/landing/Precos";
import { Rodape } from "@/components/landing/Rodape";
import { LOJA_DEMO, PRODUTOS_DEMO } from "@/lib/demo";
import { brl } from "@/lib/formato";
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

const TOMATE = "#FF5B35";

const FAIXA = ["Cardápio grátis", "QR code na mesa", "Pratos em tela cheia", "Importa PDF e planilha", "Pedido em grupo no Pro", "Sem comissão"];

const PERGUNTAS = [
  { p: "É grátis mesmo?", r: "Sim. O plano Grátis não tem prazo e não pede cartão. Você publica o cardápio, gera os QR codes das mesas e o cliente vê pratos, fotos e preços pelo celular." },
  { p: "Dá para receber pedidos pelo cardápio?", r: "Em breve, no Pro: o cliente vai montar a sacola, pedir em grupo e acompanhar o pedido. Por enquanto o cardápio é para consulta, e o pedido é feito com o atendente." },
  { p: "Vocês cobram comissão por pedido?", r: "Não. O Pro é uma mensalidade fixa e nenhum pedido paga comissão." },
  { p: "Meu cliente precisa baixar aplicativo?", r: "Não. O cardápio abre no navegador do celular, por link ou QR code." },
  { p: "Já tenho meu cardápio em PDF. Preciso digitar tudo?", r: "Não. Mande o PDF, a planilha, o Word ou cole o texto que você já usa no WhatsApp. O sistema monta os produtos e você só revisa." },
  { p: "Funciona junto com o iFood?", r: "No Pro, sim. Quando você fecha a loja no painel, ela fecha no iFood também, e dá para puxar o cardápio de lá." },
  { p: "Posso cancelar o Pro quando quiser?", r: "Pode. Você volta para o Grátis e o cardápio continua no ar, só para consulta." },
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
            <a href="#grupo" className="hover:opacity-60">Pedido em grupo</a>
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
          A mesa inteira<br />
          pede <span className="relative inline-block" style={{ color: TOMATE }}>junto<Faisca className="absolute -right-[0.42em] -top-[0.02em] w-[0.34em] text-tinta" /></span>
        </h1>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <p className="max-w-xl text-lg leading-relaxed text-suave sm:text-xl">
            O cardápio digital grátis, com QR code na mesa e pratos em tela cheia. No Pro, cada pessoa pede do próprio celular e a conta já chega dividida. <b className="text-tinta">Sem comissão por pedido.</b>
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
          <div className="traco sombra-sm absolute bottom-7 left-7 hidden max-w-xs -rotate-2 rounded-3xl bg-white p-4 md:block">
            <p className="text-xs font-bold uppercase tracking-wider text-suave">Conta dividida</p>
            {[["Ana", "#FF5B35", p2.preco], ["Bruno", "#1C7ED6", p1.preco], ["Carla", "#AE3EC9", p3.preco]].map(([n, c, v]) => (
              <p key={n as string} className="mt-2 flex items-center gap-2 text-sm font-semibold">
                <span className="size-2.5 rounded-full" style={{ background: c as string }} /> {n as string}
                <span className="ml-auto tabular-nums">{brl(v as number)}</span>
              </p>
            ))}
          </div>
          <Mover y={[0, -160]} rotate={[0, -7]} offset={["start start", "end start"]} className="absolute -bottom-12 right-3 w-[150px] sm:-bottom-16 sm:right-10 sm:w-[260px]">
            <Celular />
          </Mover>
        </div>
      </section>

      {/* Faixa correndo */}
      <section aria-label="Destaques" className="mt-28 overflow-hidden border-y-2 border-tinta py-4" style={{ background: TOMATE }}>
        <FaixaVelocidade itens={FAIXA} />
      </section>

      {/* Pedido em grupo */}
      <section id="grupo" className="mx-auto grid max-w-7xl scroll-mt-20 items-center gap-12 px-5 py-24 lg:grid-cols-2 lg:py-32">
        <Revelar className="relative">
          <div className="traco sombra overflow-hidden rounded-[32px]">
            <Mover y={[-50, 50]} scale={[1.18, 1.18]}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto(FOTOS.pizza, 1200)} alt="Amigos pegando pizza e frango na mesma mesa" className="aspect-[4/5] w-full object-cover" />
            </Mover>
          </div>
          <Mover y={[70, -70]} className="absolute -right-3 top-8 sm:-right-6">
            <div className="traco sombra-sm rotate-3 rounded-2xl bg-white px-4 py-3">
              <p className="text-xs text-suave">Pedido #128 · Mesa 7</p>
              <p className="font-bold">3 pessoas, 1 pedido</p>
            </div>
          </Mover>
        </Revelar>
        <div>
          <Revelar>
            <p className="text-sm font-bold uppercase tracking-widest" style={{ color: TOMATE }}>Só aqui · Plano Pro</p>
            <h2 className="font-display mt-3 text-5xl font-extrabold leading-[0.95] sm:text-6xl">Chega de “passa o celular que eu escolho”.</h2>
          </Revelar>
          <ol className="mt-10 space-y-7">
            {[
              ["Alguém abre o pedido", "Manda o link no grupo ou mostra o QR code na mesa."],
              ["Cada um escolhe no seu celular", "Com os adicionais e as observações de cada pessoa."],
              ["Chega um pedido só, com a conta dividida", "Cada um paga o seu, ou todo mundo divide igual."],
            ].map(([t, d], i) => (
              <Revelar como="li" key={t} atraso={0.1 + i * 0.08} className="flex gap-5">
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
          <Revelar className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <h2 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-6xl">
              Traga o cardápio que você já tem.
              <span className="block text-tinta">Do jeito que ele estiver.</span>
            </h2>
            <div>
              <p className="text-lg text-white/90">Mande o arquivo que você já usa. O sistema lê o cardápio do jeito que um garçom leria.</p>
              <p className="font-display mt-5 border-t-2 border-white/40 pt-4 text-xl">
                PDF, Excel, CSV, Google Sheets, Word ou o texto do WhatsApp.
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
                <Revelar como="li" key={t} atraso={0.1 + i * 0.1} className="flex gap-5 border-t-2 border-white/30 py-6">
                  <span className="font-display traco grid size-10 shrink-0 place-items-center rounded-full bg-white text-lg text-tinta">{i + 1}</span>
                  <div>
                    <p className="font-display text-2xl sm:text-3xl">{t}</p>
                    <p className="mt-1 text-white/85">{d}</p>
                  </div>
                </Revelar>
              ))}
              <Revelar como="li" atraso={0.4} className="font-display border-t-2 border-white/30 pt-6 text-xl">
                Depois é só conferir numa tabela e publicar.
              </Revelar>
            </ol>
          </div>
        </div>
      </section>

      {/* Recursos em blocos */}
      <section id="recursos" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 lg:py-32">
        <Revelar><h2 className="font-display max-w-3xl text-5xl font-extrabold leading-[0.95] sm:text-6xl">Cardápio completo. No plano grátis.</h2></Revelar>
        <div className="mt-12 grid gap-4 md:grid-cols-3 md:grid-rows-2">
          <Revelar className="traco sombra relative overflow-hidden rounded-[32px] md:col-span-2 md:row-span-2">
            <Mover y={[-40, 40]} scale={[1.15, 1.15]} className="h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto(FOTOS.cozinha, 1400)} alt="Cozinheiro preparando pedidos" className="h-full min-h-[360px] w-full object-cover" />
            </Mover>
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-0 p-7 text-white">
              <p className="font-display text-3xl font-extrabold">Painel de pedidos <span className="ml-1 rounded-full border-2 border-white px-2.5 py-0.5 align-middle text-sm" style={{ background: TOMATE }}>Pro</span></p>
              <p className="mt-1 max-w-md text-white/80">Pedido novo toca um aviso. Você aceita, prepara e libera, e o cliente acompanha cada etapa no celular.</p>
            </div>
            <div className="traco sombra-sm absolute right-5 top-5 rotate-2 rounded-2xl bg-white p-3 text-tinta">
              <p className="text-xs font-bold text-suave">Agora</p>
              <p className="text-sm font-bold">#131 · Mesa 4 · Em preparo</p>
            </div>
          </Revelar>
          {[
            [QrCode, "QR code em cada mesa", "O pedido chega dizendo de qual mesa veio."],
            [Palette, "A cara da sua marca", "Cor, logo, capa, fonte e três layouts."],
          ].map(([I, t, d], i) => {
            const Icone = I as typeof QrCode;
            return (
              <Revelar key={t as string} atraso={0.1 + i * 0.08} className="traco sombra flex flex-col justify-between rounded-[32px] bg-white p-7">
                <span className="traco grid size-14 place-items-center rounded-2xl text-white" style={{ background: TOMATE }}><Icone className="size-7" /></span>
                <div className="mt-10"><p className="font-display text-2xl font-extrabold">{t as string}</p><p className="mt-1 text-suave">{d as string}</p></div>
              </Revelar>
            );
          })}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            [Sparkles, "Assistente", "Tira as dúvidas do cliente e recomenda pratos fazendo perguntas."],
            [Heart, "Favoritos e link do prato", "O cliente salva o que gostou e manda o prato para os amigos."],
            [Check, "Pratos em tela cheia", "O cliente desliza pelos pratos como no Instagram."],
          ].map(([I, t, d], i) => {
            const Icone = I as typeof QrCode;
            return (
              <Revelar key={t as string} atraso={i * 0.08} className="traco sombra-sm rounded-[32px] bg-white p-7">
                <span className="traco grid size-12 place-items-center rounded-2xl bg-[#FFE3D9]"><Icone className="size-6" /></span>
                <p className="font-display mt-6 text-2xl font-extrabold">{t as string}</p><p className="mt-1 text-suave">{d as string}</p>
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
            <span className="font-display rounded-full border-2 border-white px-3 py-1 text-sm" style={{ background: TOMATE }}>Pro</span>
            <h2 className="font-display mt-5 text-5xl font-extrabold leading-[0.95] sm:text-6xl">Quando a loja crescer, o Pro acompanha.</h2>
            <p className="mt-5 max-w-md text-lg text-white/75">Uma mensalidade fixa, sem comissão. Se não quiser continuar, volta para o Grátis sem perder nada.</p>
            <div className="mt-8"><Botao href="/painel/plano">Conhecer o Pro <ArrowRight className="size-4" /></Botao></div>
          </Revelar>
          <div className="grid gap-3 self-end sm:grid-cols-2">
            {[
              [Check, "Pedidos pelo cardápio", "Sacola, pedido em grupo e conta dividida, sem comissão."],
              [Bike, "Entregas no mapa", "Veja o motoboy e deixe o cliente acompanhar a entrega chegando."],
              [BarChart3, "Dashboard", "O que vende mais, horários de pico e quem volta a pedir."],
              [Plug, "iFood, webhook e API", "Fecha a loja aqui e no iFood junto e conecta outros sistemas."],
            ].map(([I, t, d], i) => {
              const Icone = I as typeof Bike;
              return (
                <Revelar key={t as string} atraso={i * 0.08} className="rounded-3xl border-2 border-white/25 bg-white/10 p-5 backdrop-blur-md">
                  <Icone className="size-6" style={{ color: TOMATE }} />
                  <p className="font-display mt-3 text-xl">{t as string}</p><p className="text-sm text-white/75">{d as string}</p>
                </Revelar>
              );
            })}
          </div>
        </div>
      </section>

      {/* Preços */}
      <section id="precos" className="scroll-mt-20 border-y-[3px] border-tinta bg-[#FFE3D9] px-5 py-24 lg:py-32">
        <Revelar>
          <h2 className="font-display text-center text-5xl font-extrabold leading-[0.95] sm:text-6xl">Preço simples.<br />Sem comissão.</h2>
          <p className="mx-auto mb-10 mt-4 max-w-md text-center text-lg text-suave">Comece grátis. Assine o Pro só quando fizer sentido para a sua loja.</p>
        </Revelar>
        <Revelar atraso={0.1}><Precos /></Revelar>
      </section>

      {/* Dúvidas */}
      <section id="duvidas" className="mx-auto grid max-w-7xl scroll-mt-20 gap-10 px-5 py-24 lg:grid-cols-[0.8fr_1.2fr] lg:py-32">
        <Revelar><h2 className="font-display text-5xl font-extrabold leading-[0.95] sm:text-6xl">Dúvidas</h2></Revelar>
        <Revelar atraso={0.1} className="divide-y-2 divide-tinta border-y-2 border-tinta">
          {PERGUNTAS.map(({ p, r }) => (
            <details key={p} className="group py-5">
              <summary className="font-display flex cursor-pointer list-none items-center justify-between gap-4 text-xl">
                {p}<span className="traco grid size-9 shrink-0 place-items-center rounded-full bg-white text-xl transition-transform duration-200 group-open:rotate-45 group-open:bg-[#FF5B35] group-open:text-white">+</span>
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
            <p className="mt-5 text-lg text-white/75">Grátis e sem cartão. Pedidos sem comissão no Pro.</p>
            <div className="mt-8"><Botao href="/entrar?modo=criar">Criar meu cardápio grátis <ArrowRight className="size-4" /></Botao></div>
          </Revelar>
        </div>
      </section>

      <Rodape />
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

/** Celular com um cardápio de exemplo (desenho, não é print). */
function Celular({ className = "" }: { className?: string }) {
  const [p1, p2] = PRODUTOS_DEMO;
  return (
    <div className={`rotate-[4deg] rounded-[40px] bg-tinta p-2 shadow-[0_30px_60px_-15px_rgba(0,0,0,.5)] ${className}`}>
      <div className="overflow-hidden rounded-[32px] bg-[#f6f5f3]">
        <div className="relative h-20" style={{ background: `linear-gradient(135deg, ${TOMATE}, #F59F00)` }}>
          <span className="absolute left-1/2 top-2 h-4 w-16 -translate-x-1/2 rounded-full bg-tinta" />
        </div>
        <div className="-mt-6 mx-2.5 rounded-xl bg-white p-2.5 shadow-sm">
          <p className="text-xs font-extrabold">{LOJA_DEMO.nome}</p>
          <p className="text-[9px] font-bold text-green-700">● Aberto agora</p>
        </div>
        <div className="mx-2.5 mt-2 flex items-center gap-1.5 rounded-xl border-2 border-dashed p-2" style={{ borderColor: TOMATE, background: "#FFF1EC" }}>
          <div className="flex -space-x-1.5">
            {[["A", TOMATE], ["B", "#1C7ED6"], ["C", "#AE3EC9"]].map(([l, c]) => (
              <span key={l} className="grid size-5 place-items-center rounded-full border-2 border-white text-[8px] font-bold text-white" style={{ background: c }}>{l}</span>
            ))}
          </div>
          <p className="text-[10px] font-bold leading-tight">Pedido em grupo</p>
        </div>
        <div className="space-y-1.5 p-2.5">
          {[p1, p2].map((p) => (
            <div key={p.id} className="flex gap-2 rounded-lg bg-white p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.foto} alt="" className="size-11 rounded-md object-cover" />
              <div className="min-w-0"><p className="truncate text-[10px] font-bold">{p.nome}</p><p className="text-[10px] font-extrabold" style={{ color: "#D9480F" }}>{brl(p.preco)}</p></div>
            </div>
          ))}
        </div>
        <div className="mx-2.5 mb-3 flex justify-between rounded-full px-3 py-2 text-[10px] font-bold text-tinta" style={{ background: TOMATE }}>
          <span>Pedido do grupo</span><span>{brl(112.7)}</span>
        </div>
      </div>
    </div>
  );
}

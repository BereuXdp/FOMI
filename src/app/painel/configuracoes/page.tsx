"use client";

import { Check, Eye, EyeOff, KeyRound, Lock, LogOut, Monitor, Moon, Palette, ShoppingBag, Sparkles, Store, Sun, Type, User } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { SeloPro, usePlano } from "@/components/plano";
import { Campo, estiloInput } from "@/components/ui";
import { DESTAQUES, FUNDOS, type Preferencias, usePainelEscuro, usePreferencias } from "@/lib/preferencias";
import { useSessao } from "@/lib/sessao";
import { useLoja } from "@/lib/store";
import type { Tema } from "@/lib/tipos";

const ABAS = [
  { id: "conta", t: "Conta", icone: User },
  { id: "aparencia", t: "Aparência do painel", icone: Palette },
  { id: "cardapio", t: "Cardápio", icone: Store },
] as const;
type Aba = (typeof ABAS)[number]["id"];

export default function Pagina() {
  return (
    <Suspense>
      <Configuracoes />
    </Suspense>
  );
}

function Configuracoes() {
  const params = useSearchParams();
  const router = useRouter();
  const aba = (ABAS.find((a) => a.id === params.get("aba"))?.id ?? "conta") as Aba;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl font-extrabold">Configurações</h1>
      <p className="text-suave">Sua conta, o visual do painel e como o cardápio funciona.</p>

      <div role="tablist" aria-label="Seções" className="sem-barra mt-6 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 shadow-sm">
        {ABAS.map(({ id, t, icone: I }) => (
          <button
            key={id}
            role="tab"
            aria-selected={aba === id}
            onClick={() => router.replace(`/painel/configuracoes?aba=${id}`, { scroll: false })}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${aba === id ? "bg-tinta text-white" : "text-suave hover:bg-fundo"}`}
          >
            <I className="size-4" /> {t}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-6">
        {aba === "conta" && <Conta />}
        {aba === "aparencia" && <Aparencia />}
        {aba === "cardapio" && <Cardapio />}
      </div>
    </div>
  );
}

function Bloco({ titulo, texto, children, icone: I }: { titulo: string; texto?: string; children: React.ReactNode; icone?: typeof User }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start gap-3">
        {I && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-fundo"><I className="size-5" /></span>}
        <div>
          <h2 className="text-lg font-bold">{titulo}</h2>
          {texto && <p className="text-sm text-suave">{texto}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Interruptor({ ligado, mudar, rotulo, desligado }: { ligado: boolean; mudar: () => void; rotulo: string; desligado?: boolean }) {
  return (
    <span className={`flex shrink-0 items-center ${desligado ? "cursor-not-allowed opacity-50" : ""}`}>
      <input type="checkbox" className="peer sr-only" checked={ligado} disabled={desligado} onChange={mudar} aria-label={rotulo} />
      <span className="h-7 w-12 rounded-full bg-linha p-0.5 transition-colors peer-checked:bg-green-600 peer-focus-visible:ring-2 peer-focus-visible:ring-tinta [&>span]:peer-checked:translate-x-5">
        <span className="block size-6 rounded-full bg-white shadow transition-transform" />
      </span>
    </span>
  );
}

function Opcao({ ativo, onClick, children, rotulo }: { ativo: boolean; onClick: () => void; children: React.ReactNode; rotulo: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-3 text-sm font-semibold transition-colors ${ativo ? "border-tinta" : "border-linha hover:border-suave"}`}
    >
      {children}
      {rotulo}
    </button>
  );
}

function Cores({ cores, atual, mudar }: { cores: string[]; atual: string; mudar: (c: string) => void }) {
  const igual = (c: string) => atual.toLowerCase() === c.toLowerCase();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {cores.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`Cor ${c}`}
          aria-pressed={igual(c)}
          onClick={() => mudar(c)}
          className={`size-10 rounded-full border border-black/10 ${igual(c) ? "ring-4 ring-black/15 ring-offset-2" : ""}`}
          style={{ background: c }}
        />
      ))}
      <label className="flex cursor-pointer items-center gap-2 rounded-full border border-linha px-3 py-2 text-sm font-semibold">
        Outra
        <input type="color" value={atual} onChange={(e) => mudar(e.target.value)} className="size-6 cursor-pointer rounded-full border-0 bg-transparent" />
      </label>
    </div>
  );
}

/* ---------------------------------- Conta ---------------------------------- */

const soNumeros = (v: string) => v.replace(/\D/g, "").slice(0, 11);
function mascaraTelefone(v: string) {
  const n = soNumeros(v);
  if (n.length <= 2) return n.length ? `(${n}` : "";
  if (n.length <= 6) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
  if (n.length <= 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
}

function Conta() {
  const sessao = useSessao();
  const router = useRouter();
  const nomeSalvo = sessao.nome || (sessao.email?.split("@")[0] ?? "");
  const [nome, setNome] = useState(nomeSalvo);
  const [email, setEmail] = useState(sessao.email ?? "");
  const [telefone, setTelefone] = useState(mascaraTelefone(sessao.telefone));
  const [salvo, setSalvo] = useState(false);
  const [falhou, setFalhou] = useState("");

  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const telValido = !telefone || soNumeros(telefone).length >= 10;
  const mudou = nome.trim() !== nomeSalvo || email.trim().toLowerCase() !== sessao.email || soNumeros(telefone) !== sessao.telefone;
  const pode = mudou && emailValido && telValido && !!nome.trim();

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pode) return;
    setFalhou("");
    try {
      await sessao.atualizar({ nome: nome.trim(), email: email.trim().toLowerCase(), telefone: soNumeros(telefone) });
    } catch (e) {
      return setFalhou(e instanceof Error ? e.message : "Não deu para salvar.");
    }
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2500);
  };

  return (
    <>
      <Bloco titulo="Seus dados" texto="Quem acessa o painel desta loja." icone={User}>
        <form onSubmit={salvar} className="space-y-4">
          <div className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[var(--destaque)] text-2xl font-bold uppercase text-[var(--destaque-texto)]">
              {(nome || email)[0] ?? "?"}
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold capitalize">{nomeSalvo}</p>
              <p className="truncate text-sm text-suave">{sessao.email}</p>
            </div>
          </div>
          <Campo rotulo="Nome">
            <input className={estiloInput} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required />
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Campo rotulo="E-mail">
                <input className={estiloInput} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!emailValido} required />
              </Campo>
              {!emailValido && <p className="mt-1 text-xs font-semibold text-red-600">Digite um e-mail válido.</p>}
            </div>
            <div>
              <Campo rotulo="Telefone (WhatsApp)">
                <input className={estiloInput} inputMode="tel" placeholder="(11) 91234-5678" value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} autoComplete="tel" aria-invalid={!telValido} />
              </Campo>
              {!telValido && <p className="mt-1 text-xs font-semibold text-red-600">Faltam números no telefone.</p>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button disabled={!pode} className="rounded-2xl bg-tinta px-5 py-3 font-bold text-white disabled:opacity-40">Salvar dados</button>
            {salvo && <span role="status" className="flex items-center gap-1.5 text-sm font-semibold text-green-700"><Check className="size-4" /> Salvo</span>}
            {falhou && <span role="alert" className="text-sm font-semibold text-red-600">{falhou}</span>}
          </div>
        </form>
      </Bloco>

      <Senha />

      <Bloco titulo="Sessão" texto="Sair deste navegador. Para voltar, entre de novo com o seu e-mail." icone={LogOut}>
        <button
          onClick={async () => { await sessao.sair(); router.replace("/entrar?saiu=1"); }}
          className="flex items-center gap-2 rounded-2xl border border-linha px-5 py-3 font-bold text-red-600 hover:bg-red-50"
        >
          <LogOut className="size-4" /> Sair da conta
        </button>
      </Bloco>
    </>
  );
}

function forcaSenha(s: string) {
  let p = 0;
  if (s.length >= 8) p++;
  if (s.length >= 12) p++;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) p++;
  if (/\d/.test(s)) p++;
  if (/[^A-Za-z0-9]/.test(s)) p++;
  return Math.min(4, p);
}
const NIVEIS = [
  { t: "Muito fraca", cor: "bg-red-500" },
  { t: "Fraca", cor: "bg-red-500" },
  { t: "Razoável", cor: "bg-amber-500" },
  { t: "Boa", cor: "bg-green-500" },
  { t: "Forte", cor: "bg-green-600" },
];

function CampoSenha({ rotulo, valor, mudar, auto }: { rotulo: string; valor: string; mudar: (v: string) => void; auto: string }) {
  const [ver, setVer] = useState(false);
  return (
    <div>
      <Campo rotulo={rotulo}>
        <span className="relative block">
          <input className={`${estiloInput} pr-12`} type={ver ? "text" : "password"} value={valor} onChange={(e) => mudar(e.target.value)} autoComplete={auto} />
          <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Esconder senha" : "Mostrar senha"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-suave">
            {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </span>
      </Campo>
    </div>
  );
}

function Senha() {
  const { senhaTrocadaEm, trocarSenha } = useSessao();
  const [aberto, setAberto] = useState(false);
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [repetir, setRepetir] = useState("");
  const [ok, setOk] = useState(false);
  const [falhou, setFalhou] = useState("");

  const nivel = forcaSenha(nova);
  const erro =
    !atual ? "Digite a senha atual." :
    nova.length < 6 ? "A nova senha precisa de 6 caracteres ou mais." :
    nova === atual ? "A nova senha precisa ser diferente da atual." :
    nova !== repetir ? "As senhas novas não são iguais." : "";
  const limpar = () => { setAtual(""); setNova(""); setRepetir(""); };

  const trocar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (erro) return;
    setFalhou("");
    try {
      await trocarSenha(atual, nova);
    } catch (e) {
      return setFalhou(e instanceof Error ? e.message : "Não deu para trocar a senha.");
    }
    limpar();
    setAberto(false);
    setOk(true);
    setTimeout(() => setOk(false), 3000);
  };

  return (
    <Bloco titulo="Senha" texto="Use pelo menos 8 caracteres, misturando letras, números e símbolos." icone={KeyRound}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-fundo px-4 py-3">
        <div>
          <p className="font-mono text-lg tracking-widest" aria-label="Senha escondida">••••••••</p>
          <p className="text-xs text-suave">
            {senhaTrocadaEm ? `Alterada em ${new Date(senhaTrocadaEm).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}` : "Ainda não foi alterada"}
          </p>
        </div>
        {!aberto && <button onClick={() => setAberto(true)} className="rounded-xl bg-white px-4 py-2 text-sm font-bold shadow-sm">Alterar senha</button>}
      </div>
      {ok && <p role="status" className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-green-700"><Check className="size-4" /> Senha alterada</p>}

      {aberto && (
        <form onSubmit={trocar} className="mt-4 space-y-4">
          <CampoSenha rotulo="Senha atual" valor={atual} mudar={setAtual} auto="current-password" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <CampoSenha rotulo="Nova senha" valor={nova} mudar={setNova} auto="new-password" />
              {nova && (
                <div className="mt-2">
                  <div className="flex gap-1">
                    {[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.max(1, nivel) ? NIVEIS[nivel].cor : "bg-linha"}`} />)}
                  </div>
                  <p className="mt-1 text-xs text-suave">{NIVEIS[nivel].t}</p>
                </div>
              )}
            </div>
            <CampoSenha rotulo="Repita a nova senha" valor={repetir} mudar={setRepetir} auto="new-password" />
          </div>
          {(atual || nova || repetir) && erro && <p className="text-sm font-semibold text-red-600">{erro}</p>}
          {falhou && <p role="alert" className="text-sm font-semibold text-red-600">{falhou}</p>}
          <div className="flex gap-3">
            <button disabled={!!erro} className="rounded-2xl bg-tinta px-5 py-3 font-bold text-white disabled:opacity-40">Salvar nova senha</button>
            <button type="button" onClick={() => { setAberto(false); limpar(); }} className="rounded-2xl px-5 py-3 font-semibold text-suave">Cancelar</button>
          </div>
        </form>
      )}
    </Bloco>
  );
}

/* -------------------------------- Aparência -------------------------------- */

function Aparencia() {
  const p = usePreferencias();
  const escuroAgora = usePainelEscuro();
  const padrao = p.modo === "claro" && p.destaque.toLowerCase() === "#d9342b" && !p.escuro && p.fundo === "branco" && !p.textoGrande && !p.recolhido;

  return (
    <>
      <Bloco titulo="Modo" texto="Claro, escuro ou do jeito que o seu aparelho estiver." icone={Moon}>
        <div className="grid grid-cols-3 gap-3">
          {([["claro", "Claro", Sun], ["escuro", "Escuro", Moon], ["auto", "Automático", Monitor]] as const).map(([m, t, I]) => (
            <Opcao key={m} rotulo={t} ativo={p.modo === m} onClick={() => p.mudar({ modo: m })}>
              <span className={`grid h-12 w-full place-items-center rounded-lg border border-black/10 ${m === "escuro" ? "bg-[#111214] text-[#f1ece4]" : m === "claro" ? "bg-[#f3f3f3] text-[#111111]" : "bg-[linear-gradient(135deg,#f3f3f3_50%,#111214_50%)] text-[var(--destaque)]"}`}>
                <I className="size-5" />
              </span>
            </Opcao>
          ))}
        </div>
        {p.modo === "auto" && <p className="mt-3 text-sm text-suave">Agora está {escuroAgora ? "escuro" : "claro"}, igual ao seu aparelho.</p>}
      </Bloco>

      <Bloco titulo="Cor de destaque" texto="Usada no menu, nos contadores e na sua foto do painel." icone={Palette}>
        <Cores cores={DESTAQUES} atual={p.destaque} mudar={(c) => p.mudar({ destaque: c })} />
      </Bloco>

      <Bloco titulo="Menu lateral" icone={Monitor}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Opcao rotulo="Menu claro" ativo={!escuroAgora && !p.escuro} onClick={() => p.mudar({ escuro: false })}><Sun className="size-5" /></Opcao>
          <Opcao rotulo="Menu escuro" ativo={escuroAgora || p.escuro} onClick={() => p.mudar({ escuro: true })}><Moon className="size-5" /></Opcao>
          <Opcao rotulo="Aberto" ativo={!p.recolhido} onClick={() => p.mudar({ recolhido: false })}>
            <span className="flex h-5 w-8 gap-0.5"><span className="w-3 rounded-sm bg-tinta" /><span className="flex-1 rounded-sm bg-linha" /></span>
          </Opcao>
          <Opcao rotulo="Só ícones" ativo={p.recolhido} onClick={() => p.mudar({ recolhido: true })}>
            <span className="flex h-5 w-8 gap-0.5"><span className="w-1 rounded-sm bg-tinta" /><span className="flex-1 rounded-sm bg-linha" /></span>
          </Opcao>
        </div>
      </Bloco>

      <Bloco titulo="Fundo e texto" icone={Type}>
        <p className="mb-2 text-sm font-semibold">Fundo do painel <span className="font-normal text-suave">(no modo claro)</span></p>
        <div className="grid grid-cols-3 gap-3">
          {(Object.keys(FUNDOS) as Preferencias["fundo"][]).map((f) => (
            <Opcao key={f} rotulo={FUNDOS[f].nome} ativo={p.fundo === f} onClick={() => p.mudar({ fundo: f })}>
              <span className="h-6 w-full rounded-lg border border-black/10" style={{ background: FUNDOS[f].cor }} />
            </Opcao>
          ))}
        </div>
        <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-fundo px-4 py-3">
          <span>
            <span className="block font-semibold">Texto maior</span>
            <span className="block text-sm text-suave">Aumenta letras e botões do painel.</span>
          </span>
          <Interruptor ligado={p.textoGrande} mudar={() => p.mudar({ textoGrande: !p.textoGrande })} rotulo="Texto maior" />
        </label>
      </Bloco>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-suave">
        <p>Muda só o seu painel, neste navegador. As cores do cardápio ficam na aba Cardápio.</p>
        {!padrao && (
          <button onClick={() => p.mudar({ modo: "claro", destaque: "#D9342B", escuro: false, fundo: "branco", textoGrande: false, recolhido: false })} className="font-semibold text-tinta underline">
            Voltar ao visual padrão
          </button>
        )}
      </div>
    </>
  );
}

/* --------------------------------- Cardápio -------------------------------- */

const CORES_LOJA = ["#D9342B", "#E03131", "#C2255C", "#9C36B5", "#1971C2", "#0C8599", "#2F9E44", "#5C940D", "#E67700", "#1A1A1A"];
const FUNDOS_LOJA: { id: Tema["fundo"]; nome: string; cor: string }[] = [
  { id: "claro", nome: "Claro", cor: "#ffffff" },
  { id: "creme", nome: "Creme", cor: "#f7f1e6" },
  { id: "escuro", nome: "Escuro", cor: "#161514" },
];
const FONTES_LOJA: { id: Tema["fonte"]; nome: string; css: string }[] = [
  { id: "moderna", nome: "Moderna", css: "var(--f-moderna)" },
  { id: "classica", nome: "Clássica", css: "var(--f-classica)" },
  { id: "arredondada", nome: "Arredondada", css: "var(--f-arredondada)" },
];

function Cardapio() {
  const { loja, salvarLoja } = useLoja();
  const { pro } = usePlano();
  const ligado = pro && loja.pedidosOnline !== false;
  const tema = (t: Partial<Tema>) => salvarLoja({ tema: { ...loja.tema, ...t } });

  return (
    <>
      <Bloco titulo="Visual do cardápio" texto="O que o cliente vê ao abrir o seu cardápio." icone={Palette}>
        <p className="mb-2 text-sm font-semibold">Cor principal</p>
        <Cores cores={CORES_LOJA} atual={loja.cor} mudar={(c) => salvarLoja({ cor: c })} />

        <p className="mb-2 mt-6 text-sm font-semibold">Fundo</p>
        <div className="grid grid-cols-3 gap-3">
          {FUNDOS_LOJA.map((f) => (
            <Opcao key={f.id} rotulo={f.nome} ativo={loja.tema.fundo === f.id} onClick={() => tema({ fundo: f.id })}>
              <span className="grid h-10 w-full place-items-center rounded-lg border border-black/10" style={{ background: f.cor }}>
                <span className="h-2 w-8 rounded-full" style={{ background: loja.cor }} />
              </span>
            </Opcao>
          ))}
        </div>

        <p className="mb-2 mt-6 text-sm font-semibold">Letra</p>
        <div className="grid grid-cols-3 gap-3">
          {FONTES_LOJA.map((f) => (
            <Opcao key={f.id} rotulo={f.nome} ativo={loja.tema.fonte === f.id} onClick={() => tema({ fonte: f.id })}>
              <span className="text-2xl" style={{ fontFamily: f.css }}>Aa</span>
            </Opcao>
          ))}
        </div>

        <p className="mb-2 mt-6 text-sm font-semibold">Cantos</p>
        <div className="grid grid-cols-2 gap-3">
          <Opcao rotulo="Arredondados" ativo={loja.tema.cantos !== "reto"} onClick={() => tema({ cantos: "arredondado" })}><span className="h-6 w-10 rounded-xl border-2 border-tinta" /></Opcao>
          <Opcao rotulo="Retos" ativo={loja.tema.cantos === "reto"} onClick={() => tema({ cantos: "reto" })}><span className="h-6 w-10 border-2 border-tinta" /></Opcao>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href="/painel/personalizar" className="font-semibold text-tinta underline">Logo, capa e layout em Personalizar</Link>
          <a href={`/loja/${loja.slug}`} target="_blank" rel="noreferrer" className="font-semibold text-tinta underline">Ver o cardápio</a>
        </div>
      </Bloco>

      <Bloco titulo="Pedidos" icone={ShoppingBag}>
        <label className={`flex items-start gap-4 ${pro ? "cursor-pointer" : ""}`}>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-bold">Receber pedidos pelo cardápio <SeloPro /></p>
            <p className="mt-1 text-sm text-suave">
              O cliente adiciona os pratos na sacola e envia o pedido: delivery, retirada ou mesa. Junto vêm o pedido em grupo, o Monta pra mim, o quadro de pedidos e os botões para falar com a loja.
            </p>
          </div>
          <Interruptor ligado={ligado} desligado={!pro} mudar={() => salvarLoja({ pedidosOnline: !ligado })} rotulo="Receber pedidos pelo cardápio" />
        </label>

        {!pro && (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-gradient-to-r from-[#7048E8]/10 to-[#E64980]/10 p-4 text-sm">
            <Lock className="size-4 shrink-0" />
            <p className="flex-1">Por enquanto o cardápio fica só para consulta. Receber pedidos por ele chega em breve, no Pro.</p>
            <Link href="/painel/plano" className="flex items-center gap-1.5 rounded-full bg-tinta px-4 py-2 font-bold text-white">
              <Sparkles className="size-4" /> Conhecer o Pro
            </Link>
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className={`rounded-2xl border-2 p-4 ${!ligado ? "border-tinta" : "border-linha"}`}>
            <p className="flex items-center gap-2 font-bold"><Eye className="size-4" /> Só para ver {!ligado && <span className="ml-auto rounded-full bg-tinta px-2 py-0.5 text-[11px] text-white">Agora</span>}</p>
            <p className="mt-1 text-sm text-suave">Pratos, fotos, preços, modo reels e assistente. Sem sacola e sem botões de contato: o pedido é feito com o atendente.</p>
          </div>
          <div className={`rounded-2xl border-2 p-4 ${ligado ? "border-tinta" : "border-linha"}`}>
            <p className="flex items-center gap-2 font-bold"><ShoppingBag className="size-4" /> Com pedidos {ligado && <span className="ml-auto rounded-full bg-tinta px-2 py-0.5 text-[11px] text-white">Agora</span>}</p>
            <p className="mt-1 text-sm text-suave">Botão Adicionar, sacola, pagamento, pedido em grupo, acompanhamento do pedido e contato com a loja.</p>
          </div>
        </div>
      </Bloco>
    </>
  );
}

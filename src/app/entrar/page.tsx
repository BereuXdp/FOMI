"use client";

import { ArrowRight, FlaskConical, Info } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { MARCA } from "@/lib/marca";
import { FomiLogo } from "@/components/Logo";
import { fone } from "@/lib/formato";
import { useSessao } from "@/lib/sessao";

export default function Pagina() {
  return (
    <Suspense>
      <Entrar />
    </Suspense>
  );
}

function Entrar() {
  const params = useSearchParams();
  const router = useRouter();
  const entrar = useSessao((s) => s.entrar);
  const [modo, setModo] = useState<"entrar" | "criar">(params.get("modo") === "criar" ? "criar" : "entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [senha2, setSenha2] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const saiu = params.get("saiu") === "1";

  const ir = async (m: "entrar" | "criar" | "teste") => {
    setEnviando(true);
    setErro("");
    try {
      const { plano } = await entrar(m, email, senha, m === "criar" ? whatsapp : undefined);
      const volta = params.get("volta");
      router.replace(volta?.startsWith("/painel") ? volta : plano === "pro" ? "/painel" : "/painel/cardapio");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para entrar.");
      setEnviando(false);
    }
  };

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErro("Digite um e-mail válido.");
    if (senha.length < 6) return setErro("A senha precisa ter pelo menos 6 caracteres.");
    if (modo === "criar" && senha2 !== senha) return setErro("As duas senhas não são iguais.");
    if (modo === "criar" && whatsapp.replace(/\D/g, "").length < 10) return setErro("Digite o seu WhatsApp com DDD.");
    ir(modo);
  };

  /** Entra na conta de teste (a loja de exemplo do site, com o Pro liberado). */
  const entrarTeste = () => ir("teste");

  const campo = "w-full rounded-2xl border-2 border-linha bg-white px-4 py-3.5 outline-none transition focus:border-tinta";

  return (
    <div className="visual-marca grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" aria-label={MARCA.nome} className="self-start"><FomiLogo tamanho={34} /></Link>
        <div className="mx-auto my-auto w-full max-w-sm py-12">
          {saiu && <p role="status" className="mb-6 rounded-2xl bg-white p-3 text-sm font-semibold">Você saiu do painel.</p>}
          <h1 className="font-display text-5xl font-extrabold leading-[0.95]">{modo === "entrar" ? "Bom te ver de novo." : "Crie seu cardápio grátis."}</h1>
          <p className="mt-3 text-suave">{modo === "entrar" ? "Entre para ver os pedidos da sua loja." : "Sem cartão e sem comissão por pedido."}</p>

          <div className="mt-8 flex rounded-full bg-white p-1 text-sm font-bold" role="tablist">
            {(["entrar", "criar"] as const).map((m) => (
              <button key={m} role="tab" aria-selected={modo === m} onClick={() => { setModo(m); setErro(""); }} className={`flex-1 rounded-full py-2.5 ${modo === m ? "bg-tinta text-[#f4efe6]" : "text-suave"}`}>
                {m === "entrar" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>

          <form onSubmit={enviar} className="mt-6 space-y-3" noValidate>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">E-mail</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} placeholder="voce@sualoja.com.br" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Senha</span>
              <input type="password" autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={senha} onChange={(e) => setSenha(e.target.value)} className={campo} placeholder="Pelo menos 6 caracteres" />
            </label>
            {modo === "criar" && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Confirme a senha</span>
                <input type="password" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} className={campo} placeholder="Digite a senha de novo" />
                {senha2 && senha2 !== senha && <span className="mt-1.5 block text-xs font-semibold text-red-600">As senhas ainda não são iguais.</span>}
              </label>
            )}
            {modo === "criar" && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">WhatsApp</span>
                <input type="tel" inputMode="tel" autoComplete="tel" value={whatsapp} onChange={(e) => setWhatsapp(fone(e.target.value))} className={campo} placeholder="(11) 91234-5678" />
                <span className="mt-1.5 block text-xs text-suave">Mandamos um código para confirmar que é você.</span>
              </label>
            )}
            {erro && <p role="alert" className="text-sm font-semibold text-red-600">{erro}</p>}
            <button disabled={enviando} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5B35] py-4 font-bold text-[#1c1a16] disabled:opacity-60">
              {modo === "entrar" ? "Entrar" : "Criar meu cardápio"} <ArrowRight className="size-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs font-semibold text-suave">
            <span className="h-px flex-1 bg-linha" /> ou <span className="h-px flex-1 bg-linha" />
          </div>
          <button type="button" disabled={enviando} onClick={entrarTeste} className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-tinta py-3.5 font-bold transition hover:bg-tinta hover:text-[#f4efe6]">
            <FlaskConical className="size-4" /> Acessar sem conta (teste)
          </button>

          <p className="mt-6 flex gap-2 rounded-2xl border border-linha p-3 text-xs text-suave">
            <Info className="size-4 shrink-0" /> A conta de teste é compartilhada: o que você mudar nela aparece para todo mundo que testar.
          </p>
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="https://images.unsplash.com/photo-1606066889831-35faf6fa6ff6?auto=format&fit=crop&w=1400&q=75"
        alt="" className="hidden h-dvh w-full object-cover lg:sticky lg:top-0 lg:block"
      />
    </div>
  );
}


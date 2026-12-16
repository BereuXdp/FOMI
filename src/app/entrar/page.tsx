"use client";

import { ArrowRight, FlaskConical, Info } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { MARCA } from "@/lib/marca";
import { FomiLogo } from "@/components/Logo";
import { useSessao } from "@/lib/sessao";
import { useLoja } from "@/lib/store";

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
  const mudarAssinatura = useLoja((s) => s.mudarAssinatura);
  const [modo, setModo] = useState<"entrar" | "criar">(params.get("modo") === "criar" ? "criar" : "entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const saiu = params.get("saiu") === "1";

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErro("Digite um e-mail válido.");
    if (senha.length < 6) return setErro("A senha precisa ter pelo menos 6 caracteres.");
    entrar(email);
    irParaPainel();
  };

  const irParaPainel = () => {
    const volta = params.get("volta");
    const pro = useLoja.getState().assinatura.plano === "pro";
    router.replace(volta?.startsWith("/painel") ? volta : pro ? "/painel" : "/painel/cardapio");
  };

  /** Só no protótipo: entra direto numa conta de teste. */
  const entrarTeste = () => {
    entrar("teste@cardapio.test");
    mudarAssinatura({ plano: "pro", desde: Date.now() }); // tudo liberado para testar
    irParaPainel();
  };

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
            {erro && <p role="alert" className="text-sm font-semibold text-red-600">{erro}</p>}
            <button className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5B35] py-4 font-bold text-[#1c1a16]">
              {modo === "entrar" ? "Entrar" : "Criar meu cardápio"} <ArrowRight className="size-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs font-semibold text-suave">
            <span className="h-px flex-1 bg-linha" /> ou <span className="h-px flex-1 bg-linha" />
          </div>
          <button type="button" onClick={entrarTeste} className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-tinta py-3.5 font-bold transition hover:bg-tinta hover:text-[#f4efe6]">
            <FlaskConical className="size-4" /> Acessar sem conta (teste, tudo liberado)
          </button>

          <p className="mt-6 flex gap-2 rounded-2xl border border-linha p-3 text-xs text-suave">
            <Info className="size-4 shrink-0" /> Protótipo: qualquer e-mail e senha entram. O login de verdade chega junto com o banco de dados.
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

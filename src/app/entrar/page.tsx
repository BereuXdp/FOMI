"use client";

import { FlaskConical, Info } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { MARCA } from "@/lib/marca";
import { Comida } from "@/components/landing/Pecas";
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

  const campo = "w-full rounded-xl border border-linha bg-white px-4 py-3 outline-none transition-colors focus:border-tinta focus:ring-1 focus:ring-tinta";

  return (
    <div className="visual-marca grid min-h-dvh !bg-white lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" aria-label={MARCA.nome} className="self-start"><FomiLogo tamanho={34} /></Link>
        <div className="mx-auto my-auto w-full max-w-sm py-12">
          {saiu && <p role="status" className="cartao mb-6 p-3 text-sm font-semibold">Você saiu do painel.</p>}
          <h1 className="font-display text-[2.75rem] leading-none text-balance">{modo === "entrar" ? "Bom te ver de novo" : "Crie seu cardápio grátis"}</h1>
          <p className="mt-3 text-suave">{modo === "entrar" ? "Entre para cuidar do seu cardápio." : "Sem cartão e sem comissão por pedido."}</p>

          <div className="mt-8 flex rounded-lg bg-[#ececec] p-1 text-sm font-semibold" role="tablist">
            {(["entrar", "criar"] as const).map((m) => (
              <button key={m} role="tab" aria-selected={modo === m} onClick={() => { setModo(m); setErro(""); }} className={`flex-1 rounded-md py-2.5 transition-colors ${modo === m ? "bg-white shadow-sm" : "text-suave"}`}>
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
            <button disabled={enviando} className="botao-fomi botao-primario w-full disabled:opacity-60">
              {modo === "entrar" ? "Entrar" : "Criar meu cardápio"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs font-semibold text-suave">
            <span className="h-px flex-1 bg-linha" /> ou <span className="h-px flex-1 bg-linha" />
          </div>
          <button type="button" disabled={enviando} onClick={entrarTeste} className="botao-fomi botao-contorno w-full disabled:opacity-60">
            <FlaskConical className="size-4" /> Acessar sem conta (teste)
          </button>

          <p className="mt-6 flex gap-2 rounded-2xl border border-linha p-3 text-xs text-suave">
            <Info className="size-4 shrink-0" /> No teste, nada fica salvo: ao recarregar a página, tudo volta ao exemplo.
          </p>
        </div>
      </div>
      <div aria-hidden className="painel relative m-3 hidden bg-[linear-gradient(135deg,#ffd3c7,#ffe2d4_50%,#ffe9a8)] lg:sticky lg:top-3 lg:block lg:h-[calc(100dvh-1.5rem)]">
        <Comida nome="burger" className="boia absolute left-[16%] top-[27%] w-[68%]" />
        <Comida nome="batata" className="boia absolute -left-[4%] top-[2%] w-[42%] -rotate-12" />
        <Comida nome="donut" className="boia absolute -right-[7%] top-[5%] w-[42%]" />
        <Comida nome="refri" className="boia absolute bottom-[1%] left-[1%] w-[36%]" />
        <Comida nome="pizza" className="boia absolute -bottom-[3%] right-[2%] w-[44%] rotate-12" />
      </div>
    </div>
  );
}


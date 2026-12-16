"use client";

import { Loader2, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { FomiLogo } from "@/components/Logo";
import { fone } from "@/lib/formato";
import { useSessao } from "@/lib/sessao";

/** "+55 (11) 91234-5678" a partir de "5511912345678". */
const mostrar = (n: string) => (n.startsWith("55") && n.length >= 12 ? `+55 ${fone(n.slice(2))}` : `+${n}`);

/** O painel só abre depois de confirmar o WhatsApp com o código que chega lá. */
export function ConfirmarWhatsapp({ sair }: { sair: () => void }) {
  const { whatsapp, pedirCodigo, confirmarCodigo } = useSessao();
  const [trocando, setTrocando] = useState(!whatsapp);
  const [numero, setNumero] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState(whatsapp ? `Mandamos um código para ${mostrar(whatsapp)}.` : "");
  const [ocupado, setOcupado] = useState(false);
  const [espera, setEspera] = useState(0);
  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const rodar = async (f: () => Promise<void>) => {
    setOcupado(true);
    setErro("");
    try {
      await f();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu certo. Tente de novo.");
    }
    setOcupado(false);
  };

  const enviar = (novo?: string) =>
    rodar(async () => {
      await pedirCodigo(novo);
      const n = useSessao.getState().whatsapp;
      setTrocando(false);
      setCodigo("");
      setEspera(60);
      setAviso(`Mandamos um código para ${mostrar(n)}.`);
    });

  const confirmar = (c: string) => rodar(() => confirmarCodigo(c));

  return (
    <div className="visual-marca grid min-h-dvh place-items-center px-6 py-10">
      <div className="w-full max-w-sm">
        <FomiLogo tamanho={30} />
        <div className="mt-8 grid size-14 place-items-center rounded-2xl bg-[#25D366] text-white"><MessageCircle className="size-7" /></div>
        <h1 className="mt-5 font-display text-4xl font-extrabold leading-[0.95]">Confirme seu WhatsApp</h1>

        {trocando ? (
          <form onSubmit={(e) => { e.preventDefault(); if (numero.replace(/\D/g, "").length < 10) return setErro("Digite o WhatsApp com DDD."); enviar(numero); }} className="mt-6 space-y-3">
            <p className="text-suave">É por ele que avisamos sobre a sua conta. Vamos mandar um código de 6 números.</p>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">WhatsApp</span>
              <input type="tel" inputMode="tel" autoComplete="tel" autoFocus value={numero} onChange={(e) => setNumero(fone(e.target.value))} placeholder="(11) 91234-5678"
                className="w-full rounded-2xl border-2 border-linha bg-white px-4 py-3.5 outline-none focus:border-tinta" />
            </label>
            {erro && <p role="alert" className="text-sm font-semibold text-red-600">{erro}</p>}
            <button disabled={ocupado} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5B35] py-4 font-bold text-[#1c1a16] disabled:opacity-60">
              {ocupado && <Loader2 className="size-4 animate-spin" />} Mandar código
            </button>
            {whatsapp && <button type="button" onClick={() => { setTrocando(false); setErro(""); }} className="w-full text-sm font-semibold text-suave underline">Voltar</button>}
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); confirmar(codigo); }} className="mt-6 space-y-3">
            <p className="text-suave">{aviso} Digite abaixo.</p>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Código</span>
              <input
                inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={codigo} placeholder="000000"
                onChange={(e) => {
                  const c = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setCodigo(c);
                  if (c.length === 6) confirmar(c);
                }}
                className="w-full rounded-2xl border-2 border-linha bg-white px-4 py-3.5 text-center font-mono text-2xl tracking-[0.4em] outline-none focus:border-tinta"
              />
            </label>
            {erro && <p role="alert" className="text-sm font-semibold text-red-600">{erro}</p>}
            <button disabled={ocupado || codigo.length !== 6} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5B35] py-4 font-bold text-[#1c1a16] disabled:opacity-60">
              {ocupado && <Loader2 className="size-4 animate-spin" />} Confirmar
            </button>
            <div className="flex justify-between text-sm font-semibold text-suave">
              <button type="button" disabled={ocupado || espera > 0} onClick={() => enviar()} className="underline disabled:no-underline disabled:opacity-60">
                {espera > 0 ? `Reenviar em ${espera}s` : "Reenviar código"}
              </button>
              <button type="button" onClick={() => { setTrocando(true); setErro(""); }} className="underline">Trocar número</button>
            </div>
          </form>
        )}
        <button onClick={sair} className="mt-10 text-sm text-suave underline">Sair da conta</button>
      </div>
    </div>
  );
}

"use client";

import { Check, Copy, Download, ExternalLink, Pencil, Printer, QrCode } from "lucide-react";
import Link from "next/link";
import QR from "qrcode";
import { useEffect, useRef, useState } from "react";
import { estiloInput } from "@/components/ui";
import { api } from "@/lib/api";
import { useLoja } from "@/lib/store";

/** "Pão & Cia Lanches" → "pao-cia-lanches" (enquanto a pessoa digita). */
const limpar = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-/, "").slice(0, 40);

function useEndereco() {
  const slug = useLoja((s) => s.loja.slug);
  const [origem, setOrigem] = useState("");
  useEffect(() => setOrigem(location.origin), []);
  return { slug, origem, url: `${origem}/loja/${slug}` };
}

/** Caixa com o link do cardápio e o botão de copiar. */
function CaixaLink() {
  const { url } = useEndereco();
  const [copiado, setCopiado] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // sem https o navegador não libera a área de transferência: seleciona e copia do jeito antigo
      campo.current?.select();
      document.execCommand("copy");
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <input ref={campo} readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Link do cardápio" className={`${estiloInput} min-w-0 flex-1 font-semibold`} />
      <button onClick={copiar} className="flex items-center gap-2 rounded-2xl bg-tinta px-5 py-3 font-bold text-white">
        {copiado ? <Check className="size-4" /> : <Copy className="size-4" />} {copiado ? "Copiado" : "Copiar link"}
      </button>
      <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-2xl border border-linha bg-white px-4 py-3 font-semibold">
        <ExternalLink className="size-4" /> Abrir
      </a>
    </div>
  );
}

/** Versão curta, no topo do Cardápio. */
export function LinkCompacto() {
  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="font-bold">Link do seu cardápio</p>
        <Link href="/painel/link" className="flex items-center gap-1.5 text-sm font-semibold text-[var(--destaque)]"><QrCode className="size-4" /> QR code e mudar o link</Link>
      </div>
      <CaixaLink />
    </section>
  );
}

/** Página inteira: link, QR code e o final do link personalizado. */
export function LinkCompleto() {
  const { slug, origem, url } = useEndereco();
  const nome = useLoja((s) => s.loja.nome);
  const [qr, setQr] = useState("");
  const [novo, setNovo] = useState(slug);
  const [estado, setEstado] = useState<{ ok?: string; erro?: string; salvando?: boolean }>({});

  useEffect(() => {
    if (origem) QR.toDataURL(url, { margin: 2, width: 800, color: { dark: "#1a1a1a" } }).then(setQr);
  }, [url, origem]);
  useEffect(() => setNovo(slug), [slug]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = novo.replace(/-$/, "");
    setEstado({ salvando: true });
    try {
      const r = await api<{ slug: string }>("/api/painel/link", "PATCH", { slug: s });
      useLoja.setState((st) => ({ loja: { ...st.loja, slug: r.slug } }));
      setEstado({ ok: "Link novo salvo. Copie de novo e troque o QR code que estiver impresso." });
    } catch (err) {
      setEstado({ erro: err instanceof Error ? err.message : "Não deu para salvar." });
    }
  };

  const imprimir = () => {
    const w = window.open("", "_blank", "width=600,height=800");
    if (!w) return;
    const n = nome.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    w.document.write(`<title>QR code - ${n}</title><body style="font-family:sans-serif;text-align:center;padding:40px">
      <h1 style="margin:0">${n}</h1><p>Aponte a câmera para ver o cardápio</p>
      <img src="${qr}" style="width:360px;max-width:90%"/><p style="font-size:14px">${url}</p></body>`);
    w.document.close();
    w.onload = () => w.print();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="mb-1 font-bold">Link do seu cardápio</p>
          <p className="mb-4 text-sm text-suave">Mande no WhatsApp, ponha na bio do Instagram ou no Google Meu Negócio.</p>
          <CaixaLink />
        </section>

        <form onSubmit={salvar} className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="mb-1 flex items-center gap-2 font-bold"><Pencil className="size-4" /> Personalizar o link</p>
          <p className="mb-4 text-sm text-suave">Escolha um final fácil de lembrar, como o nome da loja.</p>
          <label className="flex items-stretch overflow-hidden rounded-2xl border border-linha bg-fundo focus-within:border-tinta">
            <span className="flex items-center whitespace-nowrap px-3 text-sm text-suave">{origem.replace(/^https?:\/\//, "")}/loja/</span>
            <input value={novo} onChange={(e) => { setNovo(limpar(e.target.value)); setEstado({}); }} aria-label="Final do link" className="min-w-0 flex-1 bg-white px-3 py-3 font-semibold outline-none" />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button disabled={estado.salvando || novo.replace(/-$/, "") === slug || novo.length < 3} className="rounded-2xl bg-tinta px-5 py-3 font-bold text-white disabled:opacity-40">
              {estado.salvando ? "Salvando…" : "Salvar link"}
            </button>
            {estado.ok && <span role="status" className="text-sm font-semibold text-green-700">{estado.ok}</span>}
            {estado.erro && <span role="alert" className="text-sm font-semibold text-red-600">{estado.erro}</span>}
          </div>
          <p className="mt-3 text-xs text-suave">Atenção: o link antigo para de funcionar, e QR codes já impressos também.</p>
        </form>
      </div>

      <section className="rounded-3xl bg-white p-5 text-center shadow-sm">
        <p className="font-bold">QR code do cardápio</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt={`QR code do link ${url}`} className="mx-auto my-4 w-full max-w-64" /> : <div className="mx-auto my-4 aspect-square w-full max-w-64 rounded-2xl bg-fundo" />}
        <div className="grid gap-2">
          <a href={qr} download={`qrcode-${slug}.png`} className="flex items-center justify-center gap-2 rounded-2xl bg-tinta py-3 font-bold text-white"><Download className="size-4" /> Baixar imagem</a>
          <button onClick={imprimir} disabled={!qr} className="flex items-center justify-center gap-2 rounded-2xl border border-linha py-3 font-semibold"><Printer className="size-4" /> Imprimir</button>
        </div>
      </section>
    </div>
  );
}

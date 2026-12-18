import type { Estilo } from "@/lib/tipos";

/** Miniatura de cada tema novo, para a escolha em Personalizar. */
export function MiniTema({ estilo, cor }: { estilo: Estilo; cor: string }) {
  if (estilo === "minimal")
    return (
      <span className="flex flex-col gap-2">
        {[0, 1].map((i) => (
          <span key={i} className="flex items-center gap-2">
            <span className="flex flex-1 flex-col gap-1"><span className="h-1.5 w-16 rounded-full bg-black/70" /><span className="h-1 w-24 rounded-full bg-black/15" /></span>
            <span className="size-7 rounded-md bg-black/10" style={i === 0 ? { background: cor } : undefined} />
          </span>
        ))}
      </span>
    );
  if (estilo === "noturno")
    return (
      <span className="flex flex-col gap-1.5">
        {[0, 1].map((i) => (
          <span key={i} className="flex items-center gap-2 rounded-lg p-1.5" style={{ background: "rgba(255,255,255,.08)" }}>
            <span className="flex flex-1 flex-col gap-1"><span className="h-1.5 w-14 rounded-full bg-white/80" /><span className="h-1 w-8 rounded-full" style={{ background: "#F5C46B" }} /></span>
            <span className="size-6 rounded-full" style={{ background: i === 0 ? cor : "rgba(255,255,255,.2)" }} />
          </span>
        ))}
      </span>
    );
  return (
      <span className="flex gap-1.5">
        {[0, 1, 2].map((i) => <span key={i} className="h-14 flex-1 rounded-lg border-2 border-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a]" style={{ background: i === 0 ? cor : "#fff" }} />)}
      </span>
    );
  return (
    <span className="flex flex-col items-center gap-1.5">
      <span className="font-serif text-xl italic leading-none">Bistrô</span>
      <span className="flex items-center gap-1.5 text-[9px]" style={{ color: cor }}><span className="h-px w-6 bg-current" />✦<span className="h-px w-6 bg-current" /></span>
      <span className="flex w-full items-baseline gap-1.5 text-[11px]"><span className="font-serif">Croissant</span><span className="flex-1 border-b border-dotted border-current opacity-40" /><b>12</b></span>
    </span>
  );
}

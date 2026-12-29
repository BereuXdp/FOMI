import type { Estilo } from "@/lib/tipos";

/** Miniatura de cada tema, para a escolha em Personalizar. */
export function MiniTema({ estilo, cor }: { estilo: Estilo; cor: string }) {
  if (estilo === "gourmet")
    return (
      <span className="flex flex-col gap-1.5">
        <span className="font-serif text-lg font-light uppercase leading-none tracking-tight">Massas</span>
        {[["Ravioli", 56], ["Nhoque", 48]].map(([n, v]) => <span key={n} className="flex items-baseline gap-1.5 text-[10px] leading-none"><span className="font-serif">{n}</span><span className="flex-1 border-b border-dotted border-current opacity-40" /><b style={{ color: "#d6c6a3" }}>{v}</b></span>)}
      </span>
    );
  if (estilo === "delivery")
    return (
      <span className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-1 flex-col gap-1">
            <span className="h-8 rounded-md bg-black/10" style={i === 0 ? { background: cor } : undefined} />
            <span className="h-1 w-3/4 rounded-full bg-black/60" /><span className="h-1 w-1/2 rounded-full bg-black/20" />
          </span>
        ))}
      </span>
    );
  if (estilo === "minimal")
    return (
      <span className="flex flex-col gap-2">
        {[0, 1].map((i) => (
          <span key={i} className="flex items-center gap-2">
            <span className="flex flex-1 flex-col gap-1"><span className="h-1.5 w-1/2 rounded-full bg-black/70" /><span className="h-1 w-3/4 rounded-full bg-black/15" /></span>
            <span className="size-6 rounded-md bg-black/10" style={i === 0 ? { background: cor } : undefined} />
          </span>
        ))}
      </span>
    );
  if (estilo === "noturno")
    return (
      <span className="flex flex-col gap-1.5">
        {[0, 1].map((i) => (
          <span key={i} className="flex items-center gap-2 rounded-lg p-1" style={{ background: "rgba(255,255,255,.08)" }}>
            <span className="flex flex-1 flex-col gap-1 pl-1"><span className="h-1.5 w-1/2 rounded-full bg-white/80" /><span className="h-1 w-1/4 rounded-full" style={{ background: "#F5C46B" }} /></span>
            <span className="size-5 rounded-full" style={{ background: i === 0 ? cor : "rgba(255,255,255,.2)" }} />
          </span>
        ))}
      </span>
    );
  if (estilo === "vitrine")
    return (
      <span className="grid grid-cols-2 gap-1">
        {["col-span-2 h-8", "h-6", "h-6"].map((c, i) => (
          <span key={i} className={`flex items-end rounded-md p-1 ${c}`} style={{ background: i === 0 ? cor : i === 1 ? "#8a8a8a" : "#3d3d3d" }}><span className="h-1 w-1/2 rounded-full bg-white/90" /></span>
        ))}
      </span>
    );
  return (
    <span className="flex flex-col items-center gap-1">
      <span className="font-serif text-lg italic leading-none">Café</span>
      <span className="flex items-center gap-1.5 text-[8px] leading-none" style={{ color: cor }}><span className="h-px w-6 bg-current" />✦<span className="h-px w-6 bg-current" /></span>
      <span className="font-serif text-[10px] leading-tight">Croissant</span>
      <span className="font-serif text-[10px] leading-none opacity-60">12</span>
    </span>
  );
}

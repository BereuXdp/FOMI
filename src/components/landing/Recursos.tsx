import { CalendarClock, FileText, GripVertical, Images, MessageCircle, QrCode, Store, Tags, type LucideIcon } from "lucide-react";
import { Revelar } from "./Movimento";

const RECURSOS: [LucideIcon, string, string][] = [
  [QrCode, "Link e QR code", "Escolha o final do link, baixe e imprima o QR code."],
  [CalendarClock, "Abre e fecha sozinho", "Horário por dia e promoções com hora marcada, que somem quando acabam."],
  [FileText, "Cardápio em PDF", "Exporte com as suas cores e o QR code, pronto para imprimir."],
  [MessageCircle, "Assistente", "Tira as dúvidas do cliente e recomenda pratos fazendo perguntas."],
  [Tags, "Etiquetas com ícone", "Alérgenos, vegano, picante ou as etiquetas da sua loja."],
  [GripVertical, "Organize arrastando", "Mude pratos e categorias de lugar e veja a prévia do celular na hora."],
  [Images, "Pratos em tela cheia", "O cliente desliza pelos pratos como no Instagram."],
  [Store, "Vários cardápios", "Filiais, eventos ou a carta de bebidas, cada um com o seu link e tema."],
];

export function Recursos() {
  return (
    <ul className="mt-12 grid gap-3 text-left sm:grid-cols-2 2xl:grid-cols-4">
      {RECURSOS.map(([I, t, d], i) => (
        <Revelar como="li" key={t} atraso={(i % 4) * 0.06} className="rounded-lg border border-linha bg-white p-6">
          <span aria-hidden className="grid size-11 place-items-center rounded-lg bg-[#111] text-white"><I className="size-5" strokeWidth={1.6} /></span>
          <h3 className="mt-10 text-2xl leading-tight tracking-[-0.01em]">{t}</h3>
          <p className="mt-2 leading-snug text-suave">{d}</p>
        </Revelar>
      ))}
    </ul>
  );
}

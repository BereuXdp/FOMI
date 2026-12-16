import type { Categoria, Horarios, Loja, Turno } from "./tipos";

/**
 * Horário de funcionamento e categorias com horário (promoções).
 * Tudo no horário de Brasília, igual no servidor (que roda em UTC) e no celular do cliente.
 * Turno que fecha antes de abrir (18:00 → 02:00) atravessa a meia-noite.
 */

export const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export type Agora = { dia: number; min: number; dataHora: string };

const FORMATO = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const SEMANA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Dia da semana, minuto do dia e "AAAA-MM-DDTHH:MM" em Brasília. */
export function agoraLocal(t = Date.now()): Agora {
  const p = Object.fromEntries(FORMATO.formatToParts(t).map((x) => [x.type, x.value]));
  return { dia: SEMANA.indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute), dataHora: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}` };
}

const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/** Está dentro de algum turno? Olha o turno de hoje e o de ontem que passou da meia-noite. */
export function dentroDoHorario(h: Horarios, a: Agora) {
  const hoje = h[a.dia];
  if (hoje) {
    const ab = minutos(hoje.abre), fe = minutos(hoje.fecha);
    if (fe > ab ? a.min >= ab && a.min < fe : a.min >= ab) return true;
  }
  const ontem = h[(a.dia + 6) % 7];
  if (ontem) {
    const ab = minutos(ontem.abre), fe = minutos(ontem.fecha);
    if (fe <= ab && a.min < fe) return true;
  }
  return false;
}

/** O botão do painel é uma pausa: ligado, a loja segue o horário (ou fica aberta, sem horário automático). */
export const abertaAgora = (loja: Loja, a = agoraLocal()) => loja.aberta && (!loja.horarioAuto || dentroDoHorario(loja.horarios ?? [], a));

const hora = (h: string) => (h.endsWith(":00") ? `${Number(h.slice(0, 2))}h` : `${Number(h.slice(0, 2))}h${h.slice(3)}`);

/** "hoje às 18h", "amanhã às 11h30", "sexta às 18h" ou null se não abre na próxima semana. */
export function proximaAbertura(h: Horarios, a: Agora): string | null {
  for (let i = 0; i < 8; i++) {
    const d = (a.dia + i) % 7;
    const t = h[d];
    if (!t || (i === 0 && minutos(t.abre) <= a.min)) continue;
    return `${i === 0 ? "hoje" : i === 1 ? "amanhã" : DIAS[d].toLowerCase()} às ${hora(t.abre)}`;
  }
  return null;
}

/** "Ter a Dom, 18h às 23h30": junta os dias seguidos com o mesmo horário. */
export function resumoHorario(h: Horarios): string {
  const grupos: { de: number; ate: number; t: Turno }[] = [];
  // começa na segunda para "Seg a Dom" sair inteiro
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const t = h[d];
    if (!t) continue;
    const ult = grupos.at(-1);
    const seguido = ult && (ult.ate + 1) % 7 === d && ult.t.abre === t.abre && ult.t.fecha === t.fecha;
    if (seguido) ult.ate = d;
    else grupos.push({ de: d, ate: d, t });
  }
  if (!grupos.length) return "Fechado";
  return grupos
    .map((g) => `${g.de === g.ate ? DIAS_CURTOS[g.de] : `${DIAS_CURTOS[g.de]} a ${DIAS_CURTOS[g.ate]}`}, ${hora(g.t.abre)} às ${hora(g.t.fecha)}`)
    .join("; ");
}

/** Categoria com horário (promoção): aparece só nos dias e horas marcados, e some depois de "termina". */
export function categoriaVisivel(c: Categoria, a = agoraLocal()) {
  const q = c.quando;
  if (!q) return true;
  if (q.termina && a.dataHora >= q.termina) return false;
  if (!q.dias.length) return false;
  const turno: Turno = { abre: q.de || "00:00", fecha: q.ate || "00:00" };
  return dentroDoHorario(Array.from({ length: 7 }, (_, d) => (q.dias.includes(d) ? turno : null)), a);
}

/** "Sex e Sáb, 18h às 20h · até 20/12 23h59" para mostrar no painel. */
export function resumoQuando(c: Categoria) {
  const q = c.quando;
  if (!q) return "";
  const dias = q.dias.length === 7 ? "Todos os dias" : [...q.dias].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7)).map((d) => DIAS_CURTOS[d]).join(", ");
  const horas = q.de && q.ate && !(q.de === "00:00" && q.ate === "00:00") ? `, ${hora(q.de)} às ${hora(q.ate)}` : "";
  const fim = q.termina ? ` · até ${q.termina.slice(8, 10)}/${q.termina.slice(5, 7)} ${hora(q.termina.slice(11))}` : "";
  return `${dias || "Nenhum dia"}${horas}${fim}`;
}

"use client";

/**
 * Leitores de arquivo do importador. Rodam no navegador (o arquivo não sai do computador),
 * e as bibliotecas pesadas só carregam quando usadas.
 */
import { deTabela, deTexto, type LinhaImportada } from "./importar";
import type { Categoria, Produto } from "./tipos";

export type Progresso = (texto: string, pct?: number) => void;

export type Resultado =
  | { tipo: "linhas"; linhas: LinhaImportada[]; textoBruto?: string }
  | { tipo: "backup"; categorias: Categoria[]; produtos: Produto[] };

const ext = (f: File) => f.name.toLowerCase().split(".").pop() ?? "";

export async function lerArquivo(f: File, progresso: Progresso): Promise<Resultado> {
  const e = ext(f);
  if (["xlsx", "xlsm", "xls", "xlsb", "ods", "csv", "tsv"].includes(e)) return { tipo: "linhas", linhas: await lerPlanilha(f) };
  if (e === "pdf" || f.type === "application/pdf") return lerPdf(f, progresso);
  if (f.type.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "heic", "bmp"].includes(e)) {
    throw new Error("Foto não é aceita por enquanto. Use o PDF com texto, uma planilha, o Word ou cole o texto do cardápio.");
  }
  if (e === "json") {
    const d = JSON.parse(await f.text());
    if (Array.isArray(d.produtos) && Array.isArray(d.categorias)) return { tipo: "backup", categorias: d.categorias, produtos: d.produtos };
    if (Array.isArray(d)) return { tipo: "linhas", linhas: deTabela([Object.keys(d[0] ?? {}), ...d.map((o: object) => Object.values(o))]) };
    throw new Error("JSON em formato desconhecido.");
  }
  if (e === "docx") return { tipo: "linhas", ...(await lerDocx(f)) };
  if (["txt", "md", "rtf"].includes(e) || f.type.startsWith("text/")) {
    const texto = await f.text();
    return { tipo: "linhas", linhas: deTexto(texto), textoBruto: texto };
  }
  throw new Error(`Formato .${e} ainda não suportado. Tente Excel, CSV, PDF, Word ou texto.`);
}

async function lerPlanilha(f: File): Promise<LinhaImportada[]> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
  const todas: LinhaImportada[] = [];
  // Cada aba pode ser uma categoria (ex.: aba "Pizzas", aba "Bebidas")
  for (const nome of wb.SheetNames) {
    const linhas = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[nome], { header: 1, raw: true, defval: "" });
    const lidas = deTabela(linhas);
    if (wb.SheetNames.length > 1) lidas.forEach((l) => l.categoria === "Cardápio" && (l.categoria = nome));
    todas.push(...lidas);
  }
  return todas;
}

export function lerCsvTexto(csv: string) {
  const sep = (csv.split("\n")[0].match(/;/g)?.length ?? 0) > (csv.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : csv.includes("\t") ? "\t" : ",";
  const linhas = csv.split(/\r?\n/).map((l) => {
    const cels: string[] = [];
    let atual = "", aspas = false;
    for (const ch of l) {
      if (ch === '"') aspas = !aspas;
      else if (ch === sep && !aspas) { cels.push(atual); atual = ""; }
      else atual += ch;
    }
    cels.push(atual);
    return cels;
  });
  return deTabela(linhas);
}

/** Texto colado: se parece tabela (tabs vindos do Excel ou ; / ,), lê como tabela. */
export function lerTextoColado(t: string): LinhaImportada[] {
  const primeiras = t.split("\n").slice(0, 5);
  const tabela = primeiras.filter((l) => l.includes("\t") || (l.match(/;/g)?.length ?? 0) >= 1).length >= Math.min(3, primeiras.length);
  return tabela ? lerCsvTexto(t) : deTexto(t);
}

/** Cardápio de uma loja no iFood pelo link dela. */
export async function lerIfood(link: string): Promise<LinhaImportada[]> {
  const r = await fetch("/api/importar/ifood", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erro ?? "Não consegui ler o cardápio do iFood.");
  return d.linhas;
}

export async function lerGoogleSheets(url: string): Promise<LinhaImportada[]> {
  const r = await fetch(`/api/planilha?url=${encodeURIComponent(url)}`);
  const d = await r.json();
  if (!r.ok) throw new Error(d.erro ?? "Não consegui abrir a planilha.");
  return lerCsvTexto(d.csv);
}

async function lerPdf(f: File, progresso: Progresso): Promise<Resultado> {
  progresso("Abrindo o PDF…");
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: await f.arrayBuffer() }).promise;
  let texto = "";
  for (let p = 1; p <= doc.numPages; p++) {
    progresso(`Lendo página ${p} de ${doc.numPages}…`, p / doc.numPages);
    const pagina = await doc.getPage(p);
    const conteudo = await pagina.getTextContent();
    // Agrupa os pedaços de texto por linha (mesma altura na página)
    const linhas = new Map<number, { x: number; s: string }[]>();
    for (const it of conteudo.items as { str: string; transform: number[] }[]) {
      if (!it.str?.trim()) continue;
      const y = Math.round(it.transform[5] / 3) * 3;
      const l = linhas.get(y) ?? [];
      l.push({ x: it.transform[4], s: it.str });
      linhas.set(y, l);
    }
    texto += [...linhas.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([, ps]) => ps.sort((a, b) => a.x - b.x).map((x) => x.s).join(" "))
      .join("\n") + "\n";
  }

  // PDF escaneado (só imagem) não tem texto para ler
  if (texto.replace(/\s/g, "").length < 40) {
    throw new Error("Esse PDF é uma imagem escaneada, sem texto para ler. Use o PDF original do cardápio, uma planilha ou cole o texto.");
  }
  return { tipo: "linhas", linhas: deTexto(texto), textoBruto: texto };
}

/** Word (.docx): tabelas viram tabela, o resto vira texto. Lê o XML direto do zip. */
async function lerDocx(f: File): Promise<{ linhas: LinhaImportada[]; textoBruto: string }> {
  const XLSX = await import("xlsx");
  const zip = XLSX.CFB.read(new Uint8Array(await f.arrayBuffer()), { type: "array" });
  const entrada = XLSX.CFB.find(zip, "word/document.xml");
  if (!entrada?.content) throw new Error("Não consegui ler esse arquivo do Word.");
  const xml = new TextDecoder().decode(entrada.content as Uint8Array);
  const dom = new DOMParser().parseFromString(xml, "application/xml");
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const textoDe = (el: Element) => [...el.getElementsByTagNameNS(W, "t")].map((t) => t.textContent).join("");
  const tabelas = [...dom.getElementsByTagNameNS(W, "tbl")];
  if (tabelas.length) {
    const linhas = tabelas.flatMap((t) => [...t.getElementsByTagNameNS(W, "tr")].map((tr) => [...tr.getElementsByTagNameNS(W, "tc")].map(textoDe)));
    return { linhas: deTabela(linhas), textoBruto: "" };
  }
  const texto = [...dom.getElementsByTagNameNS(W, "p")].map(textoDe).join("\n");
  return { linhas: deTexto(texto), textoBruto: texto };
}

export async function baixarModelo() {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.aoa_to_sheet([
    ["Código", "Categoria", "Nome", "Descrição", "Preço", "Preço Grande", "Foto (link)"],
    ["101", "Lanches", "X-Salada", "Pão, hambúrguer, queijo, alface e tomate", 22.9, "", ""],
    ["102", "Lanches", "X-Bacon", "Pão, hambúrguer, queijo e bacon", 26.9, "", ""],
    ["201", "Pizzas", "Calabresa", "Molho, mussarela, calabresa e cebola", 39.9, 54.9, ""],
    ["301", "Bebidas", "Refrigerante lata", "350 ml", 6, "", ""],
  ]);
  ws["!cols"] = [{ wch: 8 }, { wch: 14 }, { wch: 22 }, { wch: 44 }, { wch: 10 }, { wch: 14 }, { wch: 30 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Cardápio");
  XLSX.writeFile(wb, "modelo-cardapio.xlsx");
}

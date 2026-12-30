import { novoId } from "./formato";
import type { Categoria, GrupoComplemento, Produto } from "./tipos";

/** Uma linha do cardápio importado, antes de virar produto. O dono revisa tudo. */
export type LinhaImportada = {
  id: string;
  incluir: boolean;
  categoria: string;
  codigo: string;
  nome: string;
  descricao: string;
  preco: number;
  precosExtras: number[]; // tamanhos (P/M/G) quando a linha tem vários preços
  foto?: string;
  /** já vem pronto de outro sistema (iFood) */
  complementos?: GrupoComplemento[];
};

const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** "R$ 32,90", "32.90", "1.234,50", "32" → número */
export function lerPreco(v: unknown): number | null {
  if (typeof v === "number") return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
  if (typeof v !== "string") return null;
  let s = v.replace(/r\$|\s/gi, "");
  if (!/^\d{1,3}([.\s]\d{3})*([.,]\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(s)) return null;
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/\.\d{3}$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return n > 0 && n < 100000 ? n : null;
}

// ---------------------------------------------------------------------------
// Tabelas (Excel, CSV, ODS, Google Sheets)
// ---------------------------------------------------------------------------

const CABECALHOS: Record<"codigo" | "nome" | "preco" | "categoria" | "descricao" | "foto", string[]> = {
  codigo: ["codigo", "cod", "cod.", "codigo do produto", "cod produto", "cod. produto", "sku", "ref", "ref.", "referencia", "plu", "id", "n", "no", "n°", "nº", "#"],
  nome: ["nome", "produto", "item", "prato", "titulo", "name", "descricao do produto"],
  preco: ["preco", "valor", "price", "preco de venda", "preco venda", "r$", "vlr"],
  categoria: ["categoria", "grupo", "secao", "tipo", "category", "departamento", "sessao"],
  descricao: ["descricao", "ingredientes", "detalhes", "description", "obs", "observacao", "composicao"],
  foto: ["foto", "imagem", "image", "url da foto", "link da foto", "img", "url"],
};

export function deTabela(linhas: unknown[][]): LinhaImportada[] {
  const limpas = linhas.filter((l) => l.some((c) => String(c ?? "").trim() !== ""));
  if (!limpas.length) return [];

  // 1. Procura a linha de cabeçalho nas 10 primeiras
  let iCab = -1;
  const col: Partial<Record<keyof typeof CABECALHOS, number>> = {};
  for (let i = 0; i < Math.min(10, limpas.length) && iCab < 0; i++) {
    const cels = limpas[i].map((c) => sem(String(c ?? "")));
    const achou: typeof col = {};
    (Object.keys(CABECALHOS) as (keyof typeof CABECALHOS)[]).forEach((k) => {
      const j = cels.findIndex((c, idx) => c && CABECALHOS[k].some((h) => c === h || c.startsWith(h + " ") || c.startsWith(h + "(")) && !Object.values(achou).includes(idx));
      if (j >= 0) achou[k] = j;
    });
    if (achou.nome !== undefined || (achou.preco !== undefined && Object.keys(achou).length >= 2)) {
      iCab = i;
      Object.assign(col, achou);
    }
  }

  const corpo = iCab >= 0 ? limpas.slice(iCab + 1) : limpas;

  // 2. Sem cabeçalho: adivinha pelas colunas
  if (iCab < 0) {
    const n = Math.max(...corpo.map((l) => l.length));
    const notas = Array.from({ length: n }, (_, j) => {
      const vals = corpo.map((l) => l[j]).filter((v) => String(v ?? "").trim());
      return {
        j,
        precos: vals.filter((v) => lerPreco(v) !== null).length / (vals.length || 1),
        tam: vals.reduce<number>((s, v) => s + String(v).length, 0) / (vals.length || 1),
        cheia: vals.length,
      };
    });
    // coluna de código: valores curtos tipo "101", "A12", "00045", quase todos diferentes
    const pareceCodigo = (j: number) => {
      const vals = corpo.map((l) => String(l[j] ?? "").trim()).filter(Boolean);
      return vals.length > 1 && vals.filter((v) => /^[a-z]{0,3}[-.]?\d{1,6}[a-z]?$/i.test(v)).length / vals.length > 0.8 && new Set(vals).size / vals.length > 0.9 && !vals.some((v) => /[.,]\d{2}$/.test(v));
    };
    const codigo = notas.find((x) => pareceCodigo(x.j) && notas.some((y) => y.j !== x.j && y.precos > 0.4));
    if (codigo) col.codigo = codigo.j;
    const preco = [...notas].filter((x) => x.j !== col.codigo).sort((a, b) => b.precos - a.precos)[0];
    if (preco && preco.precos > 0.4) col.preco = preco.j;
    const textos = notas.filter((x) => x.j !== col.preco && x.j !== col.codigo && x.precos < 0.3 && x.cheia > 0);
    if (textos[0]) col.nome = textos[0].j;
    const desc = textos.slice(1).sort((a, b) => b.tam - a.tam)[0];
    if (desc && desc.tam > 18) col.descricao = desc.j;
    else if (desc) col.categoria = desc.j;
  }

  // Colunas extras de preço por tamanho ("Preço G", "Média", "Família"...)
  const cab = iCab >= 0 ? limpas[iCab].map((c) => sem(String(c ?? ""))) : [];
  const colunasTamanho = cab
    .map((c, j) => (j !== col.preco && j !== col.codigo && /preco|valor|^[pmg]$|grande|medi[ao]|pequen|broto|familia|gigante/.test(c) ? j : -1))
    .filter((j) => j >= 0);

  // 3. Monta as linhas. Linha só com texto e sem preço = título de categoria.
  const saida: LinhaImportada[] = [];
  let catAtual = "Cardápio";
  for (const l of corpo) {
    const txt = (k: keyof typeof CABECALHOS) => (col[k] !== undefined ? String(l[col[k]!] ?? "").trim() : "");
    const precoCel = col.preco !== undefined ? l[col.preco] : undefined;
    const preco = lerPreco(precoCel);
    const nome = txt("nome");
    const preenchidas = l.filter((c) => String(c ?? "").trim()).length;

    if (!preco && preenchidas === 1 && !txt("codigo")) {
      catAtual = String(l.find((c) => String(c ?? "").trim())).trim();
      continue;
    }
    if (!nome) continue;
    // outros preços na linha (P/M/G)
    const extras = colunasTamanho
      .map((j) => lerPreco(l[j]))
      .filter((x): x is number => x !== null);
    saida.push({
      id: novoId(),
      incluir: true,
      categoria: txt("categoria") || catAtual,
      codigo: txt("codigo"),
      nome,
      descricao: txt("descricao"),
      preco: preco ?? 0,
      precosExtras: extras.slice(0, 4),
      foto: /^https?:\/\//.test(txt("foto")) ? txt("foto") : undefined,
    });
  }
  return saida;
}

// ---------------------------------------------------------------------------
// Texto corrido (PDF, foto do cardápio, texto colado)
// ---------------------------------------------------------------------------

const RE_PRECO = /(?:R\$\s*)?(\d{1,4}(?:\.\d{3})*[,.]\d{2})(?!\d)|R\$\s*(\d{1,4})(?![\d,.])/gi;

export function deTexto(texto: string): LinhaImportada[] {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && !/^(p[aá]gina|page)\s*\d+/i.test(l));

  const saida: LinhaImportada[] = [];
  let cat = "Cardápio";
  let pendente: string | null = null; // nome esperando o preço na próxima linha

  const precosDe = (l: string) => [...l.matchAll(RE_PRECO)].map((m) => lerPreco(m[1] ?? m[2])).filter((x): x is number => x !== null);
  const semPrecos = (l: string) =>
    l.replace(RE_PRECO, " ").replace(/\.{2,}|_{2,}|…+|-{2,}/g, " ").replace(/\s+/g, " ").replace(/[\s/|:–-]+$/g, "").trim();
  // nome que ficou esperando um preço que não veio: entra sem preço, para aparecer na revisão
  // (só se parece nome de prato; telefone, site e e-mail de PDF ficam de fora)
  const pareceNome = (l: string) => /\p{L}{2}/u.test(l) && l.length <= 60 && !/https?:|www\.|@|\d{4,}|:$/i.test(l);
  const soltarPendente = () => {
    if (pendente && pareceNome(pendente.split("§")[0])) saida.push(item(cat, pendente, []));
    pendente = null;
  };
  const pareceCategoria = (l: string) =>
    l.length <= 32 && !/[,.;]$/.test(l) && (l === l.toUpperCase() || /^[A-ZÀ-Ú][\wÀ-ú\s&/-]+$/.test(l)) && l.split(" ").length <= 4 && /[A-Za-zÀ-ú]{3}/.test(l);

  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    const precos = precosDe(l);
    const resto = semPrecos(l);

    if (precos.length && resto.length >= 2) {
      // "X-Burguer ..... 25,90"
      soltarPendente();
      saida.push(item(cat, resto, precos));
      pendente = null;
    } else if (precos.length && pendente) {
      // preço sozinho na linha, logo depois do nome
      saida.push(item(cat, pendente, precos));
      pendente = null;
    } else if (!precos.length) {
      const prox = linhas[i + 1] ?? "";
      const proxSoPreco = precosDe(prox).length > 0 && semPrecos(prox).length < 2;
      const ultimo = saida[saida.length - 1];
      if (proxSoPreco) {
        if (pendente && ultimo?.nome !== pendente) {
          // nome + descrição antes do preço
          pendente = `${pendente}§${l}`;
        } else pendente = l;
      } else if (pareceCategoria(l) && prox && (l === l.toUpperCase() || precosDe(prox).length > 0 ||
        // "X-Tudo" + "Pão, carne e ovo" sem preço é prato com descrição, não categoria
        (!pareceCategoria(prox) && !/,/.test(prox) && prox.length <= 32))) {
        soltarPendente();
        cat = capitalizar(l);
      } else if (pendente && !pendente.includes("§") && l.length > 12) {
        // descrição do prato que ainda não tem preço
        pendente = `${pendente}§${l}`;
      } else if (!pendente && ultimo && !ultimo.descricao && l.length > 12) {
        ultimo.descricao = l;
      } else {
        soltarPendente();
        pendente = l;
      }
    }
  }
  soltarPendente();
  return saida;
}

/**
 * Tira o código do produto do texto: "101 - X-Burger", "101. X-Burger", "#101 X-Burger",
 * "[101] X-Burger", "Cód. 101 X-Burger", "X-Burger (cód. 101)", "A12 - X-Burger".
 * Número solto só vale com 3+ dígitos ou zero na frente ("12 Coxinhas" é quantidade).
 */
export function separarCodigo(texto: string): { codigo: string; resto: string } {
  let t = texto.trim();
  const meio = t.match(/\(?\s*c[oó]d(?:igo)?\.?\s*:?\s*([a-z]{0,3}[-.]?\d{1,6}[a-z]?)\s*\)?/i);
  if (meio) return { codigo: meio[1].toUpperCase(), resto: (t.slice(0, meio.index) + " " + t.slice(meio.index! + meio[0].length)).replace(/\s+/g, " ").trim() };
  const inicio =
    t.match(/^[#\[(]\s*([a-z]{0,3}[-.]?\d{1,6}[a-z]?)\s*[\])]?\s*[-–.:|)]?\s+(?=\S)/i) ??
    t.match(/^([a-z]{0,3}[-.]?\d{1,6}[a-z]?)\s*[-–.:|)]\s+(?=\p{L})/iu) ??
    t.match(/^((?:0\d{1,5})|(?:\d{3,6}))\s+(?=\p{L})/u);
  if (inicio && !/^\d+\s*(ml|l|g|kg|un|unid|pç|pc)\b/i.test(t)) {
    t = t.slice(inicio[0].length);
    return { codigo: inicio[1].toUpperCase(), resto: t.trim() };
  }
  return { codigo: "", resto: t };
}

function item(categoria: string, textoBruto: string, precos: number[]): LinhaImportada {
  const { codigo, resto: texto } = separarCodigo(textoBruto);
  const [nome, ...desc] = texto.split("§");
  // "Pizza Calabresa - molho, calabresa e cebola" → nome + descrição
  const corte = desc.length ? -1 : nome.search(/\s[-–]\s|:\s/);
  const n = corte > 2 ? nome.slice(0, corte) : nome;
  const d = desc.length ? desc.join(" ") : corte > 2 ? nome.slice(corte).replace(/^\s*[-–:]\s*/, "") : "";
  const ordenados = [...precos].sort((a, b) => a - b);
  return {
    id: novoId(), incluir: true, categoria, codigo, nome: capitalizar(n.trim()), descricao: d.trim(),
    preco: ordenados[0] ?? 0, precosExtras: ordenados.slice(1, 4),
  };
}

const capitalizar = (s: string) =>
  s === s.toUpperCase() && /[A-ZÀ-Ú]{2}/.test(s)
    ? s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\s(De|Da|Do|Das|Dos|E|Com)\s/g, (m) => m.toLowerCase())
    : s;

// ---------------------------------------------------------------------------
// Revisado → produtos
// ---------------------------------------------------------------------------

const EMOJIS: [RegExp, string][] = [
  [/pizza/i, "🍕"], [/burg|lanche|x-/i, "🍔"], [/batata|fritas/i, "🍟"], [/refri|coca|guaran|bebida|suco|água|agua/i, "🥤"],
  [/cerveja|chopp|chope/i, "🍺"], [/vinho/i, "🍷"], [/caf[eé]|cappuccino/i, "☕"], [/sorvete|açaí|acai/i, "🍨"],
  [/doce|brownie|bolo|torta|pudim|sobremesa/i, "🍰"], [/salada/i, "🥗"], [/sushi|temaki|japon/i, "🍣"], [/frango|asa/i, "🍗"],
  [/carne|picanha|bife|fil[eé]/i, "🥩"], [/peixe|camar/i, "🐟"], [/massa|macarr|lasanha|espaguete/i, "🍝"], [/pastel|salgad|coxinha/i, "🥟"],
  [/hot ?dog|cachorro/i, "🌭"], [/taco|burrito/i, "🌮"], [/sopa|caldo/i, "🍲"], [/prato|executivo|marmita|refei/i, "🍛"],
];

export function emojiPara(nome: string, categoria: string) {
  return EMOJIS.find(([re]) => re.test(nome) || re.test(categoria))?.[1] ?? "🍽️";
}

export function paraProdutos(linhas: LinhaImportada[]): { categorias: Categoria[]; produtos: Produto[] } {
  const cats = new Map<string, Categoria>();
  const produtos = linhas
    .filter((l) => l.incluir && l.nome.trim())
    .map((l): Produto => {
      const nomeCat = l.categoria.trim() || "Cardápio";
      if (!cats.has(nomeCat.toLowerCase())) cats.set(nomeCat.toLowerCase(), { id: novoId(), nome: nomeCat });
      const complementos: GrupoComplemento[] = l.complementos?.length ? l.complementos : l.precosExtras.length
        ? [{
            id: novoId(), nome: "Tamanho", min: 1, max: 1,
            opcoes: [l.preco, ...l.precosExtras].map((p, i, arr) => ({
              id: novoId(),
              nome: arr.length === 3 ? ["Pequeno", "Médio", "Grande"][i] : arr.length === 2 ? ["Normal", "Grande"][i] : `Tamanho ${i + 1}`,
              preco: Math.round((p - l.preco) * 100) / 100,
            })),
          }]
        : [];
      return {
        id: novoId(), categoriaId: cats.get(nomeCat.toLowerCase())!.id, codigo: l.codigo.trim() || undefined, nome: l.nome.trim(), descricao: l.descricao.trim(),
        preco: l.preco, foto: l.foto, emoji: emojiPara(l.nome, nomeCat), serve: 1, tags: [], disponivel: l.preco > 0, complementos,
      };
    });
  return { categorias: [...cats.values()], produtos };
}

const limpo = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Prato cujo nome bate com o nome do arquivo (igual, ou um contém o outro; o mais parecido ganha). */
export function casarFoto(arquivo: string, linhas: LinhaImportada[]) {
  const n = limpo(arquivo.replace(/\.[^.]+$/, ""));
  if (!n) return undefined;
  const iguais = linhas.find((l) => limpo(l.nome) === n);
  if (iguais) return iguais;
  return linhas
    .filter((l) => { const x = limpo(l.nome); return x.length >= 3 && (n.includes(x) || x.includes(n)); })
    .sort((a, b) => Math.abs(limpo(a.nome).length - n.length) - Math.abs(limpo(b.nome).length - n.length))[0];
}

/**
 * Página do iFood salva pelo próprio dono (Ctrl+S no navegador dele). Lê categorias, pratos e preços do HTML.
 * A foto vem como endereço público do iFood: a tela baixa e guarda no Fomi (o Ctrl+S só salva as fotos que já tinham aparecido).
 */
/** Endereço de foto nos servidores de imagem do iFood (static-images.ifood.com.br, static.ifood-static.com.br). */
export const fotoDoIfood = (u?: string) => !!u && /^https:\/\/static[\w.-]*\.ifood(-static)?\.com\.br\//.test(u) && !u.includes("placeholder");

export function deIfood(html: string): LinhaImportada[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const saida: LinhaImportada[] = [];
  for (const g of doc.querySelectorAll(".restaurant-menu-group")) {
    const categoria = g.querySelector(".restaurant-menu-group__title")?.textContent?.trim() || "Cardápio";
    for (const a of g.querySelectorAll("a.dish-card")) {
      const t = (s: string) => a.querySelector(s)?.textContent?.trim() ?? "";
      // em promoção o iFood mostra o preço com desconto e o original; no cardápio vale o original
      const preco = lerPreco((t(".dish-card__price--original") || t(".dish-card__price")).replace(/a partir de/i, "")) ?? 0;
      const src = a.querySelector("img.dish-card__image:not(.dish-card__image-placeholder)")?.getAttribute("src") ?? "";
      const arq = src.split("/").pop();
      const loja = (a.getAttribute("href") ?? "").split("?")[0].split("/").pop();
      saida.push({
        id: novoId(), incluir: true, categoria, codigo: "", nome: t(".dish-card__description"), descricao: t(".dish-card__details"), preco, precosExtras: [],
        // .mhtml guarda o endereço original (vale para todas); o .html só o nome do arquivo, e aí o endereço é remontado
        foto: fotoDoIfood(src) ? src.replace(/\/upload\/t_[^/]+\//, "/upload/t_high/")
          : arq && loja ? `https://static-images.ifood.com.br/image/upload/t_high/pratos/${loja}/${encodeURIComponent(decodeURIComponent(arq))}` : undefined,
      });
    }
  }
  return saida.filter((l) => l.nome);
}

/** "Página da Web, arquivo único" (.mhtml) do Chrome/Edge: devolve a parte HTML, que vem em quoted-printable. */
export function htmlDoMhtml(mht: string) {
  const fronteira = mht.match(/boundary="?([^"\r\n;]+)/i)?.[1];
  const parte = fronteira && mht.split("--" + fronteira).find((p) => /content-type:\s*text\/html/i.test(p));
  if (!parte) return "";
  const i = parte.search(/\r?\n\r?\n/);
  const cab = parte.slice(0, i), corpo = parte.slice(i).trim();
  if (!/quoted-printable/i.test(cab)) return corpo;
  const t = corpo.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  for (let k = 0; k < t.length; k++) {
    const hex = t[k] === "=" ? t.slice(k + 1, k + 3) : "";
    if (/^[0-9A-F]{2}$/i.test(hex)) { bytes.push(parseInt(hex, 16)); k += 2; } else bytes.push(t.charCodeAt(k));
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

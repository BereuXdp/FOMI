// Desenha o banner num canvas: a mesma função faz as miniaturas, a prévia e a imagem final.
import { corDaLetra } from "./anuncios";
import { arquivoFonte } from "./fontes";
import type { FonteLoja } from "./tipos";

/** Tudo que o dono escolheu no "Criar banner". Fica guardado no banner para dar para editar depois. */
export type ArteBanner = {
  modelo: ModeloId;
  titulo: string;
  texto: string;
  /** destaque curto: preço, "NOVO", "2 por 1" */
  selo: string;
  cor: string;
  foto: string;
  /** sem isso, usa a fonte do modelo */
  fonte?: FonteLoja;
};

/** Fontes do próprio sistema; as outras são as mesmas do Personalizar. */
export const FONTES_SITE = [["display", "Divertida"], ["moderna", "Moderna"], ["arredondada", "Arredondada"], ["classica", "Clássica"]] as const;

type Desenho = "cheia" | "metade" | "redonda" | "texto";
export const MODELOS = [
  { id: "promocao", nome: "Promoção do dia", desenho: "cheia", fonte: "moderna", titulo: "Terça em dobro", texto: "Peça um, leve dois", selo: "", cor: "#1A1A1A" },
  { id: "preco", nome: "Preço em destaque", desenho: "redonda", fonte: "arredondada", titulo: "Prato da semana", texto: "Só até domingo", selo: "R$ 29,90", cor: "#D9342B" },
  { id: "happy", nome: "Happy hour", desenho: "metade", fonte: "display", titulo: "Happy hour", texto: "Todo dia, das 18h às 20h", selo: "", cor: "#FCC92B" },
  { id: "novidade", nome: "Novidade", desenho: "metade", fonte: "classica", titulo: "Chegou no cardápio", texto: "Venha provar", selo: "NOVO", cor: "#1F4D3A" },
  { id: "aviso", nome: "Aviso, sem foto", desenho: "texto", fonte: "display", titulo: "Abrimos no feriado", texto: "Das 11h às 23h", selo: "", cor: "#1F5FBF" },
] as const satisfies { id: string; nome: string; desenho: Desenho; fonte: string; titulo: string; texto: string; selo: string; cor: string }[];
export type ModeloId = (typeof MODELOS)[number]["id"];
export const modeloDe = (id: ModeloId) => MODELOS.find((m) => m.id === id) ?? MODELOS[0];

/** Fontes de letra miúda precisam de um corpo maior para dar leitura no celular. */
const ESCALA: Record<string, number> = { "Great Vibes": 1.4, "Cormorant Garamond": 1.2 };

const L = 1200, A = 600;
const imagens = new Map<string, Promise<HTMLImageElement>>();
function carregar(src: string) {
  let p = imagens.get(src);
  if (!p) {
    p = new Promise((ok, falha) => {
      const i = new Image();
      i.crossOrigin = "anonymous"; // sem isso o canvas não deixa salvar foto de outro site
      i.onload = () => ok(i);
      i.onerror = () => { imagens.delete(src); falha(new Error("foto")); };
      i.src = src;
    });
    imagens.set(src, p);
  }
  return p;
}

const fontes = new Map<string, Promise<string>>();
/** Carrega a fonte e devolve a família para o canvas. Se o arquivo falhar, cai na letra padrão. */
function carregarFonte(f: FonteLoja): Promise<string> {
  const padrao = "sans-serif";
  if (!f.url && FONTES_SITE.some(([id]) => id === f.nome)) {
    const familia = `${getComputedStyle(document.documentElement).getPropertyValue(`--f-${f.nome}`)}, ${padrao}`;
    return document.fonts.load(`800 80px ${familia}`).then(() => familia, () => familia);
  }
  const url = f.url ?? arquivoFonte(f.nome);
  let p = fontes.get(url);
  if (!p) {
    const nome = `Banner ${fontes.size}`;
    // "100 900" também nas de peso único: assim o navegador não engrossa a letra na marra
    p = new FontFace(nome, `url("${url}")`, { weight: "100 900" }).load().then(
      (face) => { document.fonts.add(face); return `"${nome}", ${padrao}`; },
      () => { fontes.delete(url); return padrao; },
    );
    fontes.set(url, p);
  }
  return p;
}

/** Foto preenchendo o retângulo, cortando o que sobra. */
function cobrir(x: CanvasRenderingContext2D, i: HTMLImageElement, px: number, py: number, l: number, a: number) {
  const k = Math.max(l / i.width, a / i.height);
  const sl = l / k, sa = a / k;
  x.drawImage(i, (i.width - sl) / 2, (i.height - sa) / 2, sl, sa, px, py, l, a);
}

function quebrar(x: CanvasRenderingContext2D, t: string, largura: number) {
  const linhas: string[] = [];
  for (const p of t.trim().split(/\s+/)) {
    const junto = linhas.length ? `${linhas[linhas.length - 1]} ${p}` : p;
    if (linhas.length && x.measureText(junto).width <= largura) linhas[linhas.length - 1] = junto;
    else linhas.push(p);
  }
  return linhas;
}

/** Diminui a letra até o texto caber na largura e no número de linhas. */
function caber(x: CanvasRenderingContext2D, t: string, peso: number, familia: string, maior: number, menor: number, largura: number, linhas: number) {
  let corpo = maior, r: string[] = [];
  for (; ; corpo -= 4) {
    x.font = `${peso} ${corpo}px ${familia}`;
    r = quebrar(x, t, largura);
    if (corpo <= menor || (r.length <= linhas && r.every((l) => x.measureText(l).width <= largura))) break;
  }
  return { corpo, linhas: r.slice(0, linhas) };
}

/** Devolve false quando a foto não carregou (o banner sai sem ela). `atual` evita que um desenho velho cubra o novo. */
export async function desenharBanner(canvas: HTMLCanvasElement, a: ArteBanner, atual = () => true): Promise<boolean> {
  const m = modeloDe(a.modelo);
  const comFoto = m.desenho !== "texto" && !!a.foto;
  const [foto, familia] = await Promise.all([
    comFoto ? carregar(a.foto).catch(() => null) : null,
    carregarFonte(a.fonte ?? { nome: m.fonte }),
  ]);
  if (!atual()) return true;

  canvas.width = L;
  canvas.height = A;
  const x = canvas.getContext("2d")!;
  x.textBaseline = "alphabetic";
  const letra = m.desenho === "cheia" && foto ? "#ffffff" : corDaLetra(a.cor);
  x.fillStyle = a.cor;
  x.fillRect(0, 0, L, A);

  let largura = 1040;
  if (foto && m.desenho === "cheia") {
    cobrir(x, foto, 0, 0, L, A);
    const g = x.createLinearGradient(0, 0, 1050, 0);
    g.addColorStop(0, "rgba(0,0,0,.84)");
    g.addColorStop(0.55, "rgba(0,0,0,.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, L, A);
    largura = 700;
  } else if (foto && m.desenho === "metade") {
    x.save();
    x.beginPath();
    x.moveTo(690, 0); x.lineTo(L, 0); x.lineTo(L, A); x.lineTo(590, A);
    x.closePath();
    x.clip();
    cobrir(x, foto, 590, 0, L - 590, A);
    x.restore();
    largura = 510;
  } else if (foto && m.desenho === "redonda") {
    x.save();
    x.beginPath();
    x.arc(900, 270, 290, 0, Math.PI * 2);
    x.clip();
    cobrir(x, foto, 610, -20, 580, 580);
    x.restore();
    largura = 530;
  }

  // selo, título e texto em bloco, no meio da altura (o rodapé fica para o botão e os pontinhos)
  x.fillStyle = letra;
  const k = (a.fonte && !a.fonte.url && ESCALA[a.fonte.nome]) || 1;
  const s = a.texto.trim() ? caber(x, a.texto, 600, familia, 44 * k, 30, largura, 2) : null;
  const altSelo = a.selo.trim() ? 92 : 0;
  // o título encolhe até o bloco todo caber acima dos pontinhos do carrossel
  let t, altura, maior = (m.desenho === "texto" ? 130 : 104) * k;
  do {
    t = caber(x, a.titulo, 800, familia, maior, 52, largura, 3);
    altura = altSelo + t.linhas.length * t.corpo * 1.04 + (s ? 22 + s.linhas.length * s.corpo * 1.25 : 0);
    maior -= 8;
  } while (altura > 440 && maior >= 52);
  let y = Math.max(40, (A - 70 - altura) / 2);
  if (altSelo) {
    const c = caber(x, a.selo, 800, familia, 46 * k, 28, largura - 56, 1);
    const l = x.measureText(c.linhas[0]).width + 56;
    x.beginPath();
    x.roundRect(80, y, l, 72, 36);
    x.fill();
    x.fillStyle = corDaLetra(letra);
    x.textBaseline = "middle";
    x.fillText(c.linhas[0], 108, y + 38);
    x.textBaseline = "alphabetic";
    x.fillStyle = letra;
    y += altSelo;
  }
  x.font = `800 ${t.corpo}px ${familia}`;
  for (const l of t.linhas) { x.fillText(l, 80, y + t.corpo * 0.84); y += t.corpo * 1.04; }
  if (s) {
    x.font = `600 ${s.corpo}px ${familia}`;
    y += 22;
    for (const l of s.linhas) { x.fillText(l, 80, y + s.corpo * 0.84); y += s.corpo * 1.25; }
  }
  return !comFoto || !!foto;
}

/** A imagem final, para enviar ao servidor. */
export async function gerarBanner(a: ArteBanner): Promise<File> {
  const c = document.createElement("canvas");
  await desenharBanner(c, a);
  const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"));
  if (!b) throw new Error("Não deu para montar a imagem. Tente com outra foto.");
  return new File([b], "banner.png", { type: "image/png" });
}

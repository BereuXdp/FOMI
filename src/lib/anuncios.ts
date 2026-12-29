// Espaço de publicidade do Fomi: as propagandas são criadas em /admin/propagandas e ficam no banco.

export type Anuncio = {
  id: string;
  /** quem anuncia, ex.: "Trokdo" */
  nome: string;
  titulo: string;
  texto: string;
  link: string;
  /** texto do botão; vazio = "Saiba mais" */
  botao: string;
  /** banner pronto (2:1). Sem ele, vira um cartão colorido com o título. */
  foto: string;
  logo: string;
  cor: string;
  noCardapio: boolean;
  noPainel: boolean;
  ativo: boolean;
  /** último dia no ar, "AAAA-MM-DD"; vazio = sem fim */
  ate: string;
};

export const ANUNCIO_NOVO: Anuncio = {
  id: "", nome: "", titulo: "", texto: "", link: "https://", botao: "", foto: "", logo: "", cor: "#1A1A1A",
  noCardapio: true, noPainel: true, ativo: true, ate: "",
};

/** De onde veio o clique. */
export const ONDE = { banner: "Banner do cardápio", rodape: "Fim do cardápio", painel: "Painel do dono" } as const;
export type Onde = keyof typeof ONDE;

/** Passa por /ir, que conta o clique e manda para o link da propaganda. */
export const linkAnuncio = (a: Anuncio, onde: Onde, slug: string) => `/ir/${a.id}?de=${onde}&loja=${encodeURIComponent(slug)}`;

/** Letra preta ou branca, a que lê melhor em cima da cor. */
export function corDaLetra(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#0a0a0a" : "#ffffff";
}

/** Limpa o que veio do formulário; devolve o erro em texto quando falta algo. */
export function validarAnuncio(b: Partial<Record<keyof Anuncio, unknown>>): Omit<Anuncio, "id"> | string {
  const t = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const a = {
    nome: t(b.nome, 40), titulo: t(b.titulo, 80), texto: t(b.texto, 200), link: t(b.link, 500), botao: t(b.botao, 24),
    foto: t(b.foto, 300), logo: t(b.logo, 300), cor: t(b.cor, 7), ate: t(b.ate, 10),
    noCardapio: b.noCardapio === true, noPainel: b.noPainel === true, ativo: b.ativo === true,
  };
  if (!a.nome) return "Diga quem está anunciando.";
  if (!a.titulo) return "Escreva o título da propaganda.";
  try {
    if (!/^https?:$/.test(new URL(a.link).protocol) || !new URL(a.link).hostname.includes(".")) throw 0;
  } catch { return "O link precisa ser o endereço inteiro, começando com https://"; }
  for (const f of [a.foto, a.logo]) if (f && !/^\/(api\/imagens|marca)\/[\w.-]+$/.test(f)) return "Envie a imagem de novo.";
  if (!/^#[0-9a-f]{6}$/i.test(a.cor)) a.cor = "#1A1A1A";
  if (a.ate && !/^\d{4}-\d{2}-\d{2}$/.test(a.ate)) return "Confira a data final.";
  return a;
}

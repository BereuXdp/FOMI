import type { GrupoComplemento } from "./tipos";
import type { LinhaImportada } from "./importar";

/** Código da loja no link do iFood (…/delivery/cidade-uf/nome-da-loja/<código>). */
export function codigoLojaIfood(link: string) {
  return link.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0].toLowerCase() ?? null;
}

const FOTOS = "https://static.ifood-static.com.br/image/upload/t_high/pratos/";
const id = () => Math.random().toString(36).slice(2, 12);
const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const numero = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 100) / 100 : 0);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lista = (...vs: unknown[]): any[] => (vs.find(Array.isArray) as any[]) ?? [];

/**
 * Catálogo público da loja no iFood → linhas da tela de revisão (com foto e complementos).
 * O formato não é documentado: lê os nomes de campo que o site do iFood usa e ignora o resto.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lerCatalogoIfood(json: any): LinhaImportada[] {
  const menu = lista(json?.data?.menu, json?.menu, json?.data?.categories, json?.categories);
  return menu.flatMap((cat) => {
    const categoria = texto(cat?.name) || "Cardápio";
    return lista(cat?.itens, cat?.items).map((it): LinhaImportada => {
      const complementos: GrupoComplemento[] = lista(it?.choices).map((g) => ({
        id: id(),
        nome: texto(g?.name) || "Escolha",
        min: Math.max(0, Number(g?.min) || 0),
        max: Math.max(1, Number(g?.max) || 1),
        opcoes: lista(g?.garnishItens, g?.garnishItems, g?.options).map((o) => ({ id: id(), nome: texto(o?.description) || texto(o?.name), preco: numero(o?.unitPrice ?? o?.price) })).filter((o) => o.nome),
      })).filter((g) => g.opcoes.length);
      const foto = texto(it?.logoUrl);
      return {
        id: id(),
        incluir: true,
        categoria,
        codigo: "",
        nome: texto(it?.description) || texto(it?.name),
        descricao: texto(it?.details),
        // preço "a partir de" quando o prato só tem preço nas opções
        preco: numero(it?.unitPrice) || numero(it?.unitMinPrice) || numero(it?.price?.value),
        precosExtras: [],
        foto: foto ? (foto.startsWith("http") ? foto : FOTOS + foto) : undefined,
        complementos,
      };
    }).filter((l) => l.nome);
  });
}

import { MARCA } from "@/lib/marca";

/**
 * Logo oficial da Fomi. Os arquivos em /public/marca são o desenho original (traço com
 * fundo transparente) e entram aqui como máscara: a cor vem do `color` de quem usa
 * (`text-*`), então a mesma logo serve em tinta, creme ou branco.
 *   fomi-simbolo.png  carinha (499×384)
 *   fomi-nome.png     "Fomi" escrito (679×261)
 *   fomi-completa.png carinha em cima do nome (679×614)
 */
const ARQUIVOS = {
  simbolo: { src: "/marca/fomi-simbolo.png", proporcao: 499 / 384 },
  nome: { src: "/marca/fomi-nome.png", proporcao: 679 / 261 },
  completa: { src: "/marca/fomi-completa.png", proporcao: 679 / 614 },
};

function Mascara({ tipo, altura, className = "" }: { tipo: keyof typeof ARQUIVOS; altura: number; className?: string }) {
  const { src, proporcao } = ARQUIVOS[tipo];
  const mascara = `url(${src}) center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ height: altura, width: altura * proporcao, mask: mascara, WebkitMask: mascara }}
    />
  );
}

/** Só o nome escrito. */
export function FomiNome({ altura = 24, className = "" }: { altura?: number; className?: string }) {
  return <Mascara tipo="nome" altura={altura} className={className} />;
}

/** Só a carinha. */
export function FomiSimbolo({ altura = 32, className = "" }: { altura?: number; className?: string }) {
  return <Mascara tipo="simbolo" altura={altura} className={className} />;
}

/** Carinha + nome. `tamanho` é a altura da carinha; `empilhada` usa a versão com o nome embaixo. */
export function FomiLogo({ tamanho = 36, empilhada = false, className = "" }: { tamanho?: number; empilhada?: boolean; className?: string }) {
  if (empilhada)
    return (
      <span role="img" aria-label={MARCA.nome} className={`inline-flex ${className}`}>
        <Mascara tipo="completa" altura={tamanho} />
      </span>
    );
  return (
    <span role="img" aria-label={MARCA.nome} className={`inline-flex items-center gap-2 ${className}`}>
      <Mascara tipo="simbolo" altura={tamanho} />
      <Mascara tipo="nome" altura={tamanho * 0.78} />
    </span>
  );
}

/** Selo quadrado: versão oficial branca no laranja (menu do painel). Arquivos oficiais em /public/marca/oficial. */
export function FomiSelo({ className = "" }: { className?: string }) {
  return (
    <span className={`grid place-items-center overflow-hidden rounded-xl bg-[#D9342B] text-white ${className}`}>
      <Mascara tipo="simbolo" altura={22} />
    </span>
  );
}

/** Os dois risquinhos da logo (recortados do símbolo oficial), para enfeitar títulos. Cor vem do text-*. */
export function Faisca({ className = "" }: { className?: string }) {
  const m = "url(/marca/fomi-faisca.png) center / contain no-repeat";
  return <span aria-hidden="true" className={`inline-block aspect-[128/118] bg-current ${className}`} style={{ mask: m, WebkitMask: m }} />;
}

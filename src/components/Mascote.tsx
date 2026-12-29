/**
 * A carinha do Fomi viva: olha para os lados, pisca e solta os risquinhos.
 * As camadas em /public/marca/mascote saíram do símbolo oficial, todas do mesmo tamanho (uma em cima da outra).
 * Quem pediu menos movimento no aparelho vê a carinha parada, na pose da logo.
 */
export function Mascote({ largura = 64, className = "" }: { largura?: number; className?: string }) {
  const camada = (nome: string, classe = "") => <img src={`/marca/mascote/${nome}.webp`} alt="" draggable={false} className={`absolute inset-0 size-full ${classe}`} />;
  return (
    <span aria-hidden="true" className={`mascote relative inline-block shrink-0 ${className}`} style={{ width: largura, aspectRatio: "539 / 424" }}>
      <span className="mascote-corpo absolute inset-0">
        {camada("rosto")}
        <span className="mascote-olhar absolute inset-0">
          {camada("olho", "mascote-olho")}
          <span className="mascote-aberto absolute inset-0">{camada("olho", "mascote-olho")}</span>
        </span>
        {camada("pisca", "mascote-pisca")}
      </span>
      {camada("faisca", "mascote-faisca")}
    </span>
  );
}

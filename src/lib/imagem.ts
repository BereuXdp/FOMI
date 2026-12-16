/** Lê uma imagem do computador e devolve reduzida (data URL JPEG), para caber no localStorage. */
export function lerImagem(arquivo: File, largura = 700): Promise<string> {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, largura / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * escala);
      c.height = Math.round(img.height * escala);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = falha;
    img.src = URL.createObjectURL(arquivo);
  });
}

import { q } from "@/lib/db";

/** Imagem pública (o id é aleatório e nunca muda de conteúdo, então o navegador guarda para sempre). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [i] = await q<{ tipo: string; dados: Buffer }>("select tipo, dados from imagens where id = $1", [id]);
  if (!i) return new Response("Imagem não encontrada", { status: 404 });
  return new Response(new Uint8Array(i.dados), {
    headers: { "Content-Type": i.tipo, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}

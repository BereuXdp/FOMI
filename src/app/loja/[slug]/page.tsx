import { Suspense } from "react";
import { Cardapio } from "@/components/cardapio/Cardapio";

export default async function Pagina({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense>
      <Cardapio slug={slug} />
    </Suspense>
  );
}

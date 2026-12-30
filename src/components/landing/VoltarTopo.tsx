"use client";

import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Botão redondo que aparece depois de rolar um pouco e leva de volta ao topo.
 * Também faz a página sempre abrir no topo ao atualizar (o navegador não volta
 * para onde estava, nem para a âncora #precos etc. que ficou no endereço).
 */
export function VoltarTopo() {
  const reduzir = useReducedMotion();
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    window.scrollTo(0, 0);

    const ver = () => setVisivel(window.scrollY > 600);
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);

  return (
    <AnimatePresence>
      {visivel && (
        <motion.button
          type="button"
          aria-label="Voltar para o início"
          onClick={() => window.scrollTo({ top: 0, behavior: reduzir ? "auto" : "smooth" })}
          initial={{ opacity: 0, transform: "translateY(12px) scale(0.9)" }}
          animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
          exit={{ opacity: 0, transform: "translateY(12px) scale(0.9)" }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="botao-fomi botao-contorno fixed bottom-5 right-5 z-50 !size-12 !p-0"
        >
          <ArrowUp className="size-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

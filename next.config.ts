import type { NextConfig } from "next";

// Fase 1 (só cardápio): Pedidos, Entregas, Mesas e Integrações saíram do menu e mandam para o Cardápio.
// As páginas continuam no código; para religar, tire daqui e volte os itens em src/app/painel/layout.tsx.
const DESLIGADAS = ["/painel", "/painel/entregas", "/painel/mesas", "/painel/integracoes"];

const nextConfig: NextConfig = {
  redirects: async () => DESLIGADAS.map((source) => ({ source, destination: "/painel/cardapio", permanent: false })),
};
export default nextConfig;

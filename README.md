# Fomi

Cardápio digital da Dev+: o cliente vê os pratos pelo QR code da mesa e, no plano Pro, pede pelo cardápio, inclusive em grupo com a conta dividida.

Protótipo em Next.js 15, React 19, Tailwind 4 e zustand. Ainda não tem backend: os dados ficam no `localStorage` do navegador.

## Rodar

```bash
npm install
npm run dev -- -p 3010
```

Abra http://localhost:3010. Para entrar no painel sem criar conta, use **Acessar sem conta (teste)** na tela de entrar.

## Onde fica cada coisa

- `src/app/page.tsx`: landing page
- `src/app/painel/`: painel do restaurante (pedidos, cardápio, importar, entregas, integrações, configurações)
- `src/app/loja/[slug]/`: cardápio que o cliente vê
- `src/lib/store.ts`: estado do protótipo (loja, produtos, pedidos)
- `src/lib/importar.ts` e `src/lib/leitores.ts`: importação de cardápio (planilha, PDF, Word, texto)
- `src/lib/planos.ts`: planos Grátis e Pro
- `src/components/Logo.tsx` e `public/marca/`: logo

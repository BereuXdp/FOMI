# Fomi

Cardápio digital da Dev+: o cliente vê os pratos pelo QR code da mesa e, no plano Pro, pede pelo cardápio, inclusive em grupo com a conta dividida.

Next.js 15, React 19, Tailwind 4, zustand e PostgreSQL (driver `pg`). As tabelas são criadas sozinhas na primeira consulta.

## Rodar

```bash
npm install
DATABASE_URL=postgres://usuario:senha@localhost:5432/fomi npm run dev -- -p 3010
```

Abra http://localhost:3010. Para entrar no painel sem criar conta, use **Acessar sem conta (teste)** na tela de entrar.

## Onde fica cada coisa

- `src/app/page.tsx`: landing page
- `src/app/painel/`: painel do restaurante (pedidos, cardápio, importar, entregas, integrações, configurações)
- `src/app/loja/[slug]/`: cardápio que o cliente vê
- `src/lib/store.ts`: estado das telas e a ligação com o servidor (o painel salva sozinho e busca pedidos a cada 4 s)
- `src/app/api/`: API (conta, painel, cardápio público, pedidos, pedido em grupo, entregador)
- `src/lib/servidor.ts` e `src/lib/db.ts`: login, sessão, tabelas e a conferência dos pedidos (preços sempre do banco)
- `src/lib/importar.ts` e `src/lib/leitores.ts`: importação de cardápio (planilha, PDF, Word, texto)
- `src/lib/planos.ts`: planos Grátis e Pro
- `src/components/Logo.tsx` e `public/marca/`: logo

# Evolvatar

A minimal Next.js + TypeScript demo that showcases Base Account sub-accounts with auto-spend permissions. When the user connects their Base wallet, Evolvatar spins up a labeled sub-account, requests a 0.01 ETH allowance, then evolves an on-canvas NFT avatar every minute by auto-spending micro-amounts (0.0001 ETH) without surfacing extra wallet pop-ups.

> **Docs reference:** built following the October 2025 Base Account sub-account flow – https://docs.base.org/base-account/improve-ux/sub-accounts

## Getting started

```bash
pnpm install # or npm install / yarn install
pnpm dev      # starts Next.js on http://localhost:3000
```

### Environment variables

Create a `.env.local` file to target the Base dev preview (default is `base-sepolia`).

```
NEXT_PUBLIC_BASE_NETWORK=base-sepolia
```

## What happens when you connect?

1. `connectAndPrepareSubAccount` (see [`lib/baseAccount.ts`](./lib/baseAccount.ts)) loads the Base Account SDK, connects the user, and either creates or reuses an "Evolvatar" sub-account.
2. The helper then calls `authorizeAutoSpend`, requesting an allowance so Evolvatar can evolve without extra prompts.
3. The main page (`app/page.tsx`) listens for that session and starts an interval that triggers `autoSpendEvolution` once per minute. Each evolution spends 0.0001 ETH, increments the stored stage counter, and re-renders the canvas avatar with a fresh color + emoji.
4. All progress persists locally via `localStorage`, so refreshing the page keeps the current evolution stage.

Deploy straight to Vercel – no additional server code is required.

# Sentinel — AI-Powered DeFi Research Terminal

A research operating system for crypto analysts: protocol dossiers, token forensics, wallet intelligence, lending analytics, governance tracking, developer telemetry, an explainable risk engine, a report generator and a data-grounded AI analyst — in one dark, keyboard-driven terminal.

Think **Bloomberg × TradingView × Notion**, built for DeFi.

## Modules

| Module | What it does |
|---|---|
| **Dashboard** | Global TVL, stablecoin supply, borrowing, liquidations, DEX/bridge volume, gas, Fear & Greed, dominance, narrative momentum — every tile with hover trends |
| **AI Research** | BloombergGPT-style chat. Streams answers grounded in the exact data the terminal renders. Claude → OpenAI → deterministic offline analyst fallback |
| **Protocol Explorer** | Aave, Morpho, Pendle, Spark, Sky/Maker, Compound, Hyperliquid, Maple, Fluid, Euler — TVL history (live via DefiLlama), markets, revenue, audits, incidents, governance, competitive set |
| **Token Explorer** | Price, mcap/FDV, supply structure, unlocks, whale concentration, utility, AI bull/bear thesis |
| **Wallet Intelligence** | Paste any 0x address → holdings, protocol usage, yield, bridge history and an AI behavioral portrait |
| **Stablecoins** | Supply chart, issuer breakdown, peg monitor with bps deviation |
| **Lending Analyzer** | Cross-venue rate/LTV/utilization comparison with an AI venue recommendation |
| **Governance** | Aggregated proposals, whale votes, quorum, impact classification |
| **GitHub Intelligence** | Commit velocity, contributors, releases, per-repo AI summaries |
| **Papers** | Curated arXiv/SSRN/ACM/IEEE library with digests, limitations, citation graph |
| **Risk Engine** | Explainable 0–100 score from nine weighted factors — every number has a written justification |
| **Reports** | Investment / due-diligence / protocol / competitive / outlook / risk reports; export Markdown or print-to-PDF |
| **Portfolio** | Watchlists as an equal-weight virtual book |

## Stack

Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · Framer Motion · TanStack Query · Zustand · Recharts · cmdk · Clerk (optional) · Supabase (optional) · Anthropic + OpenAI SDKs.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

Sentinel is fully functional with **zero keys**: live TVL/stablecoin data comes from DefiLlama's keyless API (with a seeded fallback catalog), and the AI analyst runs in deterministic offline mode.

### Unlock full capability

```bash
cp .env.example .env.local
```

| Key | Unlocks |
|---|---|
| `ANTHROPIC_API_KEY` | Streaming Claude analyst (claude-opus-4-8, adaptive thinking) + AI-refined reports |
| `OPENAI_API_KEY` | Fallback AI provider |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` | Authentication (app runs open without them) |
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cross-device persistence (`supabase/schema.sql`) |

## Keyboard

- `⌘K` — universal search (protocols, tokens, wallets, proposals, papers, AI)
- `⌘1–9` — jump between modules
- `esc` — dismiss overlays

## Architecture

```
src/
  app/            # App Router: (terminal) route group + api/ai/chat stream
  components/     # ui primitives · charts · layout shell
  features/       # feature-based modules (dashboard, ai, protocols, …)
  server/         # datasources (DefiLlama), risk engine, AI context, actions
  data/           # seed catalog — the offline knowledge base
  stores/         # zustand (persisted preferences)
  lib/            # cache, rate-limit, format, supabase, utils
```

**Data strategy:** every fetcher is wrapped in stale-while-error caching with a deterministic seeded fallback, so no page ever breaks on provider outages. **AI strategy:** provider chain (Anthropic → OpenAI → offline analyst) behind one streaming endpoint; every answer is grounded in a context document assembled from the same data the UI renders. **Risk strategy:** deterministic and explainable — no black boxes.

## Deploy

Ships to Vercel as-is (`vercel deploy`). Set env vars in the dashboard; the AI route uses Node runtime with a 120s cap for long streams.

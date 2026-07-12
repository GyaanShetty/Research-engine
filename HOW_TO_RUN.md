# How to run Sentinel

Sentinel is a Next.js 15 app. It works out of the box with **no API keys** —
live market data comes from DefiLlama's free API, and the AI analyst falls
back to a built-in offline mode when no key is set.

## Prerequisites

- **Node.js 20 or newer** (22 recommended) — check with `node --version`
- npm (ships with Node)

## 1. Install dependencies

Unzip this folder, open a terminal inside it, then:

```bash
npm install
```

## 2. Start the app

**Development (hot reload):**

```bash
npm run dev
```

**Production:**

```bash
npm run build
npm start
```

Then open **http://localhost:3000** in your browser.

## 3. (Optional) Add API keys

Everything works without keys. To unlock the full AI analyst and extras:

```bash
cp .env.example .env.local
```

Then edit `.env.local`:

| Variable | What it unlocks |
|---|---|
| `ANTHROPIC_API_KEY` | Real Claude-powered chat answers + AI-polished reports |
| `OPENAI_API_KEY` | Fallback AI provider |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` | Login / authentication (app runs open without them) |
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sync reports & watchlists across devices (run `supabase/schema.sql` in the Supabase SQL editor first) |

Restart the dev server after editing `.env.local`.

## 4. Using the terminal

- **⌘K** (Ctrl+K on Windows/Linux) — search everything: protocols, tokens, wallets, proposals, papers
- **⌘1–9** — jump between modules
- **Wallet Intelligence** — paste any `0x…` address for a behavioral profile
- **Reports** — generate a research note, then "Markdown" to download or "PDF" to print
- **Star icons** — pin tokens/protocols to your watchlist; they appear in Portfolio

## 5. Pushing to GitHub (if you want this in your repo)

From inside this folder:

```bash
git init
git add -A
git commit -m "Sentinel DeFi research terminal"
git branch -M claude/sentinel-defi-terminal-leprj8
git remote add origin https://github.com/GyaanShetty/Research-engine.git
git push -u origin claude/sentinel-defi-terminal-leprj8
```

## 6. Deploying to Vercel

```bash
npx vercel
```

Add any env vars in the Vercel dashboard → Project → Settings → Environment Variables.

## Troubleshooting

- **Port already in use** → `npm run dev -- -p 3001`
- **Charts/tiles show slightly different numbers than expected** → live DefiLlama
  data is unreachable and the built-in reference catalog is being used; the app
  keeps working either way.
- **AI chat says "offline mode"** → no `ANTHROPIC_API_KEY`/`OPENAI_API_KEY` set;
  answers still work, generated deterministically from terminal data.

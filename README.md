# EdgeRunner

**Autonomous AI-Powered Prediction Market Trading Agent**

Built for [Penn Blockchain Conference 2026 Hackathon](https://pbc2026.devpost.com)

---

## What Is EdgeRunner?

EdgeRunner is a fully autonomous trading agent that reads breaking news, identifies prediction markets that haven't caught up to the news yet, and executes trades when the math says there's an edge.

The core insight behind prediction markets is that **prices reflect collective belief, but beliefs update slower than information**. When a news event breaks, the market price is briefly wrong — and EdgeRunner is designed to find and act on that gap before it closes.

Every 15 minutes, without any human input, EdgeRunner:

1. Fetches breaking headlines from NewsAPI and BBC, Reuters, and AP RSS feeds
2. Pulls active markets from both **Gemini Prediction Markets** and **Polymarket**
3. Uses **Gemini Flash 1.5 AI** to identify which news articles are relevant to which markets
4. Estimates the true probability of each market resolving YES, factoring in the news
5. Calculates edge — how far off the current market price is from the AI's estimate
6. Sizes a position using the half-Kelly criterion and checks it against 8 risk guards
7. Executes a **paper trade** (fake bankroll, no real money) or a **live trade** on Polygon

The result is a fully observable agent: every decision logged, every reasoning step visible, every trade tracked against a starting bankroll of $1,000.

---

## Live Demo

> **[your-app.vercel.app]** — deployed on Vercel, updates every 15 minutes automatically

---

## The Product

EdgeRunner ships as a web dashboard with eight views:

### Dashboard
The home screen shows your paper bankroll, a P&L equity curve, the latest agent run stats (news fetched, markets scanned, signals generated, trades placed), and open positions. At a glance you know exactly what the agent has been doing.

### Markets
A cross-platform market browser showing active events from both Gemini and Polymarket. The **Gemini Live** tab streams real-time data directly from the Gemini Prediction Markets API — with live bid/ask prices, category filtering, and clickable order book depth for each contract.

### Compare
The standout feature: a real-time divergence scanner that finds the same prediction event priced differently on Gemini and Polymarket, ranked by how far apart they are. A 65% on Gemini vs 58% on Polymarket for the same real-world outcome is a live edge signal — and no other tool surfaces this.

### Signals
Every AI analysis the agent produces is stored as a signal, whether the trade was taken or blocked. The Signals page shows the full reasoning: AI probability, market probability, confidence, edge percentage, Kelly fraction, recommended bet, and if blocked — exactly which risk guard stopped it.

### Trades & Positions
A complete ledger of every paper (and optionally live) trade, with tabs for trade history and current open positions. Closed positions show realized P&L; open positions show unrealized P&L at the current market price.

### Agent Control
A control panel to configure the agent in real time: toggle between paper and live mode, pause/resume the 15-minute cycle, adjust risk parameters (min edge, max bet, bankroll), and trigger a manual run to watch the agent work live.

### Backtest
Replay historical signals against resolved market outcomes, generating a performance report with win rate, total P&L, a bankroll-over-time chart, and an AI-written narrative for each trade explaining the reasoning.

### Agent Run History
A log of every autonomous cycle — timestamps, duration, news fetched, markets scanned, signals generated, trades executed. Full audit trail of what the agent did and when.

---

## How It Works

### The Edge Formula

The core math is a confidence-weighted probability blend:

```
p_adjusted = p_ai × confidence + p_market × (1 - confidence)
edge       = p_adjusted − p_market
```

Where:
- `p_ai` is the Gemini Flash estimate of the true probability given the news context
- `p_market` is the current market mid price (the crowd's implied probability)
- `confidence` is the AI's self-assessed certainty (0.0–1.0)

At high confidence the agent relies on its own estimate. At low confidence it defers to the market. This is equivalent to a Bayesian update where confidence weights the evidence from new information against the prior embedded in the market price.

### Position Sizing — Half-Kelly

```
f*  = max(0,  2 × p_adjusted − 1)    # Kelly fraction for binary markets
bet = bankroll × f* × 0.5            # Half-Kelly: conservative sizing for model uncertainty
bet = clamp(bet, $5, $50)            # Hard floor and ceiling
```

Half-Kelly is used instead of full Kelly because the AI's probability estimates carry model error. Halving the fraction reduces drawdown risk while preserving most of the expected value.

### 8 Risk Guards

Every signal passes through all 8 guards before a trade is placed. If any guard fires, the trade is blocked and the reason is recorded on the signal:

| Guard | Threshold | Why |
|-------|-----------|-----|
| Minimum edge | 5% | Only trade when the advantage is meaningful |
| Minimum confidence | 40% | Reject low-certainty AI estimates outright |
| Minimum bet | $5 | Avoid dust trades |
| Maximum bet | $50 | Cap individual position size |
| Max open positions | 10 | Limit portfolio concentration |
| Max portfolio exposure | 30% of bankroll | Never put more than 30% at risk at once |
| Negative Kelly | 0 | If Kelly says don't bet, don't bet |
| Spread guard | 10% | Avoid illiquid markets where spread eats edge |

### The 9-Step Agent Loop (runs every 15 minutes)

```
Step 1 — Ingest news       NewsAPI (top headlines, 3 categories) + BBC/Reuters/AP RSS
Step 2 — Fetch markets     Gemini PM API (active + newly listed) + Polymarket Gamma API
Step 3 — Upsert DB         Normalize both sources into unified market records
Step 4 — Load news         Pull unprocessed articles from DB
Step 5 — AI matching       Gemini Flash identifies relevant news-market pairs (1 batch call)
Step 6 — Save links        Persist news-market relevance links with AI reasoning
Step 7 — Estimate probs    Gemini Flash estimates P(YES) per market (up to 5 calls/cycle)
Step 8 — Score edge        Edge formula + Kelly + all 8 risk guards → signal record
Step 9 — Execute           Paper: write trade to DB. Live: submit to Polymarket CLOB on Polygon.
```

---

## Bounty Targets

### Bounty 1 — Polymarket: Autonomous News-Driven Trading Agent ($1,000)

> *"Build a fully autonomous trading agent that monitors real-time news sources, analyzes Polymarket orderbooks, estimates predictive edge, and executes trades autonomously."*

**Data Ingestion Strategy**
Four independent news sources run in parallel every cycle: NewsAPI (top headlines across business, science, technology, politics, health, sports) plus BBC News, Reuters, and AP News via RSS. Articles are deduplicated by MD5 hash of their URL before insertion — the agent never processes the same story twice. NewsAPI requests are spread across category batches to stay within the 100 req/day free tier limit.

**Confidence Scoring Logic**
The confidence-adjusted probability formula is mathematically principled. It is a weighted average of two probability estimates — the AI's forward-looking estimate and the market's backward-looking crowd estimate — where the weight `confidence` represents how much new information the news adds relative to what the market already knows. When confidence is 1.0, the formula reduces to `p_adjusted = p_ai` (trust the AI completely). When confidence is 0.0, it reduces to `p_adjusted = p_market` (trust the market, don't trade). The Kelly fraction derivation for binary markets simplifies to `f* = 2p - 1`, and half-Kelly provides a conservative multiplier for the real-world model uncertainty.

**Execution & Code Quality**
The agent loop is a single 9-step async function in `src/lib/agent/agent-loop.ts`. Trade execution supports both paper mode (PostgreSQL write) and live mode (`@polymarket/clob-client` SDK submitting market orders on Polygon chain 137). Every signal is stored in the database regardless of action taken, providing a complete audit trail.

**Simulated Run / Backtest Log**
The Backtest page replays historical signals against resolved markets and generates a downloadable JSON export (`GET /api/export/backtest`) containing all agent runs, signals, and summary statistics — the exact deliverable format the bounty requires.

---

### Bounty 2 — Gemini: Best Use of Prediction Markets API ($1,000)

> *"Build the most compelling, polished, and useful application powered by the Gemini Prediction Markets API."*

**8 Gemini PM API Endpoints Used**

| # | Endpoint | How Used |
|---|----------|----------|
| 1 | `GET /prediction-markets/events` | Main market discovery on every agent cycle |
| 2 | `GET /prediction-markets/events/newly-listed` | Scans freshly listed markets (highest edge potential) |
| 3 | `GET /prediction-markets/events/recently-settled` | Calibration — track prediction accuracy over time |
| 4 | `GET /prediction-markets/events/{eventId}` | Detailed event data when agent matches a market |
| 5 | `GET /prediction-markets/categories` | Category browser in the Markets UI |
| 6 | `GET /v1/book/{symbol}` | Live order book depth, per-contract in the UI |
| 7 | `GET /v1/pubticker/{symbol}` | Last trade price for spread calculation |
| 8 | `GET /v2/ticker/{symbol}` | Extended ticker data including day open price |

**Innovation — Cross-Platform Price Divergence**
The Compare page finds prediction events that exist on both Gemini and Polymarket and ranks them by how differently each exchange has priced them. This is genuinely novel: Gemini and Polymarket are separate liquidity pools with different participant bases, so the same event can be priced differently for hours after news breaks. EdgeRunner turns this structural gap into a real-time edge scanner — a feature that doesn't exist anywhere else.

**API Integration Depth**
Gemini data flows through three distinct product surfaces simultaneously:
- **Agent loop** — market discovery and order book spread validation on every 15-minute cycle
- **Markets dashboard** — live streaming of events, contracts, prices, and order book depth with category filtering
- **Compare page** — cross-referenced against Polymarket data for divergence analysis

---

## Running Locally

**Prerequisites:** Node.js 18+, a free [Neon](https://neon.tech) database, a [Google AI Studio](https://aistudio.google.com/app/apikey) key, and a [NewsAPI](https://newsapi.org/register) key.

```bash
git clone https://github.com/shivanshshrivas/pbc-2026
cd pbc-2026
npm install
cp .env.example .env.local
# Edit .env.local with your keys
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), go to **Agent**, and click **Run Now**.

### Environment Variables

| Variable | Required | Source |
|----------|----------|--------|
| `DATABASE_URL` | Yes | [neon.tech](https://neon.tech) free PostgreSQL |
| `GEMINI_API_KEY` | Yes | [aistudio.google.com](https://aistudio.google.com) free |
| `NEWSAPI_KEY` | Yes | [newsapi.org](https://newsapi.org) free (100 req/day) |
| `CRON_SECRET` | Yes | Any random string — `openssl rand -base64 32` |
| `POLYMARKET_PRIVATE_KEY` | Live mode only | Your Polygon wallet private key |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router, TypeScript) |
| UI | Tailwind CSS + shadcn/ui + Recharts |
| Database | Neon PostgreSQL + Drizzle ORM |
| AI | Gemini Flash 1.5 (Google AI Studio, free tier) |
| Market Data | Gemini Prediction Markets API + Polymarket Gamma API |
| Trade Execution | Polymarket CLOB API + `@polymarket/clob-client` (Polygon) |
| News | NewsAPI + rss-parser (BBC, Reuters, AP News) |
| Hosting | Vercel (serverless functions, cron jobs, CDN) |

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│              Vercel Cron (every 15 min)              │
│              POST /api/cron/run-agent                │
└──────────────────────┬───────────────────────────────┘
                       │
           ┌───────────▼──────────┐
           │    News Ingestion    │ NewsAPI + BBC/Reuters/AP RSS
           └───────────┬──────────┘
                       │
           ┌───────────▼──────────┐
           │    Market Fetcher    │ Gemini PM API (8 endpoints)
           │                      │ + Polymarket Gamma API
           └───────────┬──────────┘
                       │
           ┌───────────▼──────────┐
           │   Gemini Flash AI    │ Prompt 1: News-market matching
           │                      │ Prompt 2: Probability estimation
           └───────────┬──────────┘
                       │
           ┌───────────▼──────────┐
           │    Edge Scorer       │ p_adjusted = p_ai×c + p_market×(1-c)
           │    + Kelly Sizing    │ Half-Kelly + 8 risk guards
           └───────────┬──────────┘
                       │
           ┌───────────▼──────────┐
           │   Trade Executor     │ Paper → PostgreSQL
           │                      │ Live  → Polymarket CLOB (Polygon)
           └───────────┬──────────┘
                       │
           ┌───────────▼──────────┐
           │   Neon PostgreSQL    │ 9 tables: markets, snapshots,
           │   (Drizzle ORM)      │ news, links, signals, trades,
           └───────────┬──────────┘ positions, runs, config
                       │
           ┌───────────▼──────────┐
           │  Next.js Dashboard   │ Dashboard · Markets · Compare
           │  (Vercel hosted)     │ Trades · Agent · Backtest
           └──────────────────────┘ Signals · Run History
```

---

## Known Limitations

- Paper mode is the default — live trading requires a funded Polygon wallet with USDC
- Gemini Flash free tier: 15 RPM / 1M tokens per day; the agent processes up to 5 probability estimates per cycle
- NewsAPI free tier: 100 requests/day; the agent fetches 3 categories (~30 articles) per run
- Cross-platform matching uses keyword overlap, not semantic similarity; some pairs may be approximate
- Calibration data (win rate, Brier score) builds up over time as markets resolve — day one shows zero

---

Questions? Open a GitHub issue or reach out via the hackathon platform.

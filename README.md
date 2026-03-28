# EdgeRunner

**Autonomous AI prediction market trading agent.**
Reads breaking news. Finds mispriced contracts on Polymarket. Sizes bets with Kelly math. Executes. No human required.

![Next.js](https://img.shields.io/badge/Next.js_14-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on_Vercel-black?style=flat-square&logo=vercel)
![Gemini](https://img.shields.io/badge/Gemini_2.5_Flash-4285F4?style=flat-square&logo=google&logoColor=white)
![PBC 2026](https://img.shields.io/badge/Penn_Blockchain_Conference-2026-8B5CF6?style=flat-square)

**[Live Demo](https://edge-runner-pbc.vercel.app)** &nbsp;|&nbsp; [PBC 2026 Hackathon](https://pbc2026.devpost.com) &nbsp;|&nbsp; [Source](https://github.com/shivanshshrivas/pbc-2026)

---

## The Problem

Prediction markets price the current crowd consensus, not the future truth. When news breaks, the crowd updates slowly. For a window of minutes to hours, the market price is measurably wrong.

That gap is **edge**. EdgeRunner automates the entire pipeline: ingest news, identify relevant markets, estimate the true probability with AI, calculate edge, size a bet, execute. Every 15 minutes, with no paid services.

---

## Quick Start

```bash
git clone https://github.com/shivanshshrivas/pbc-2026
cd pbc-2026
npm install
cp .env.example .env.local   # fill in four keys (see below)
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), go to **Agent**, click **Run Now**. The full pipeline runs live and logs every step.

You need four free keys: [Neon](https://neon.tech) (Postgres), [Google AI Studio](https://aistudio.google.com/app/apikey) (Gemini), [NewsAPI](https://newsapi.org/register), and any random string for `CRON_SECRET`.

---

## How the Agent Works

One cycle runs every 15 minutes via Vercel Cron. Nine steps, all logged.

```
 1  INGEST NEWS        NewsAPI top headlines across 7 categories (business, science,
                       technology, politics, health, sports, entertainment), 10 articles
                       each. Plus BBC, Reuters, and AP via RSS. Articles are deduplicated
                       by MD5 hash of their URL before insertion. The original
                       Reuters and AP RSS feeds shut down years ago, so those two
                       run through a Google News RSS search filtered to each outlet.

 2  FETCH MARKETS      Gemini PM API: active events + newly-listed (for the dashboard).
                       Polymarket Gamma API: top 200 markets by 24h volume (for trading).
                       All three calls run concurrently via Promise.allSettled.

 3  NORMALIZE          Both sources unified into one schema. Gemini events expand to
                       individual YES/NO contracts, up to 3 per event. Polymarket
                       categories are inferred via keyword rules since Gamma API returns
                       none. Everything upserted to Postgres in batches of 50.

 4  LOAD UNPROCESSED   Pull articles from DB that have not been matched yet.

 5  AI MATCHING        Gemini 2.5 Flash identifies which articles relate to which
                       Polymarket markets. News is split into parallel batches of 25
                       and run concurrently. Pairs below 0.3 relevance are discarded.
                       Only Polymarket markets are matched here. Gemini PM has no
                       trade execution API, so it feeds the dashboard only.

 6  SAVE LINKS         Persist news-market pairs and AI relevance reasoning to DB.

 7  ESTIMATE PROBS     Gemini 2.5 Flash estimates P(YES | news context) for each matched
                       market. Up to 15 calls per cycle, running at concurrency 5.
                       Each call returns probability + confidence + reasoning.

 8  SCORE EDGE         Confidence-adjusted formula + Kelly sizing + 8 risk guards.
                       A signal record is written regardless of outcome, including
                       the exact guard that blocked a trade.

 9  EXECUTE            Trade passes all guards: paper mode writes to Postgres.
                       Live mode submits a Fill-or-Kill market order to the Polymarket
                       CLOB on Polygon (chain 137) via @polymarket/clob-client.
                       The executor derives L2 API credentials from the wallet key
                       and averages into existing positions if one is already open.
```

---

## The Math

### Confidence-Adjusted Probability

The market price is the crowd's current best guess. Gemini 2.5 Flash reads the news and produces a competing estimate. $c$, the AI's self-reported confidence, decides whose guess wins:

$$\hat{p} = p_{ai} \cdot c \;+\; p_{mkt} \cdot (1 - c)$$

$$\text{edge} = \hat{p} - p_{mkt}$$

| Symbol | Meaning |
|:------:|---------|
| $p_{ai}$ | Gemini 2.5 Flash probability estimate given the news |
| $p_{mkt}$ | Current Polymarket mid price (implied probability) |
| $c$ | AI self-assessed confidence, a value in $[0, 1]$ |
| $\hat{p}$ | Confidence-adjusted probability used for all downstream sizing |

When $c = 1$: trust the AI completely, $\hat{p} = p_{ai}$. When $c = 0$: the news adds nothing, $\hat{p} = p_{mkt}$, no trade. This is a Bayesian update: $c$ is the weight of new evidence against the prior embedded in the market price.

### Position Sizing: Half-Kelly

For a binary prediction market, the Kelly-optimal fraction of bankroll to bet is:

$$f^* = \max\!\left(0,\; \frac{\hat{p} - p_{mkt}}{1 - p_{mkt}}\right)$$

Full Kelly is theoretically optimal but practically aggressive. AI probability estimates carry model error, and overbetting on uncertain estimates produces deep drawdowns. The agent uses half-Kelly and clamps the result:

$$\text{bet} = \text{bankroll} \times f^* \times 0.5$$

$$\text{bet} = \text{clamp}(\text{bet},\; \$5,\; \$50)$$

The \$5 floor avoids trades too small to clear overhead. The \$50 ceiling caps single-position exposure regardless of what Kelly recommends.

### Risk Guards

Every signal passes all 8 guards. First failure short-circuits and records the block reason on the signal record.

| # | Guard | Threshold | Why it exists |
|:-:|-------|:---------:|---------------|
| 1 | Min edge | $\geq 5\%$ | Only trade with a real statistical advantage |
| 2 | Min confidence | $\geq 40\%$ | Reject weak AI estimates before any sizing |
| 3 | Min bet | $\geq \$5$ | No dust trades |
| 4 | Max bet | $\leq \$50$ | Cap single-position size regardless of Kelly |
| 5 | Max open positions | $\leq 10$ | Limit portfolio concentration |
| 6 | Max portfolio exposure | $\leq 30\%$ of bankroll | Never put more than \$300 at risk at once |
| 7 | Negative Kelly | $f^* > 0$ | If the math says no, the math says no |
| 8 | Spread guard | bid-ask $\leq 10\%$ | Avoid illiquid markets where spread eats edge |

---

## The Dashboard

Seven pages. Everything the agent does is visible from the browser.

| Page | What you see |
|------|-------------|
| **Dashboard** | Bankroll curve, P&L chart, latest run summary, open positions |
| **Markets** | Gemini + Polymarket browser with live order book depth per contract |
| **Compare** | Cross-platform divergence scanner: same event, different prices on each exchange |
| **Signals** | Full AI reasoning per signal: probabilities, edge, Kelly fraction, block reason |
| **Trades** | Trade ledger with realized P&L on closed positions, unrealized P&L on open |
| **Agent** | Control panel plus run history: paper/live toggle, risk params, manual trigger |
| **Backtest** | Replay signals against resolved outcomes, download JSON export |

The **Compare** page is the feature that does not exist anywhere else. Gemini and Polymarket are separate liquidity pools with different participant bases. The same event can be priced at 65% on one exchange and 58% on the other for hours after news breaks. EdgeRunner surfaces that divergence in real time, ranked by spread size, updated every cycle.

---

## Gemini Prediction Markets API

Eight endpoints used across the agent loop, Markets UI, and Compare page.

Gemini Prediction Markets has no order execution API. EdgeRunner uses it for the Markets browser and the Compare divergence scanner. All AI matching, signal generation, and trade execution runs against Polymarket.

| # | Endpoint | Used for |
|:-:|----------|---------|
| 1 | `GET /v1/prediction-markets/events` | Market discovery on every agent cycle |
| 2 | `GET /v1/prediction-markets/events/newly-listed` | Fresh market tracking in the Markets UI |
| 3 | `GET /v1/prediction-markets/events/recently-settled` | Calibration against resolved outcomes |
| 4 | `GET /v1/prediction-markets/events/{ticker}` | Full event detail for individual market views |
| 5 | `GET /v1/prediction-markets/categories` | Category browser in the Markets UI |
| 6 | `GET /v1/book/{symbol}` | Live order book depth per contract |
| 7 | `GET /v1/pubticker/{symbol}` | Bid/ask/last for spread calculation |
| 8 | `GET /v2/ticker/{symbol}` | OHLC and extended data for the Markets page |

Base URL: `https://api.gemini.com`. No authentication required for public market data.

---

## Environment Variables

| Variable | Required | Source |
|----------|:--------:|--------|
| `DATABASE_URL` | Yes | [neon.tech](https://neon.tech) free Postgres |
| `GEMINI_API_KEY` | Yes | [aistudio.google.com](https://aistudio.google.com) free |
| `NEWSAPI_KEY` | Yes | [newsapi.org](https://newsapi.org) free, 100 req/day |
| `CRON_SECRET` | Yes | Any string: `openssl rand -base64 32` |
| `POLYMARKET_PRIVATE_KEY` | Live mode only | Polygon wallet private key |

---

## Architecture

```
Vercel Cron  (POST /api/cron/agent-loop, every 15 min)
    |
    +-- News Ingestion        NewsAPI (7 categories x 10 articles)
    |                         BBC direct RSS
    |                         Reuters + AP via Google News RSS proxy
    |
    +-- Market Fetch          Gemini PM API  ->  dashboard + compare only
    |   (concurrent)          Polymarket Gamma API  ->  matching + trading
    |
    +-- AI Pipeline           Gemini 2.5 Flash
    |   (Polymarket only)     Matching: parallel batches of 25 news articles
    |                         Estimation: up to 15 calls, concurrency 5
    |
    +-- Edge Scorer           p_hat = p_ai*c + p_mkt*(1-c)
    |                         Kelly  =  (p_hat - p_mkt) / (1 - p_mkt)
    |                         bet    =  bankroll * Kelly * 0.5, clamped $5-$50
    |
    +-- Trade Executor        Paper:  Postgres write, averages into open positions
    |                         Live:   FOK market order via Polymarket CLOB
    |                                 L2 API key derived from Polygon wallet
    |                                 Chain 137 (Polygon mainnet)
    |
    +-- Neon PostgreSQL       9 tables: markets, snapshots, news, links,
         (Drizzle ORM)        signals, trades, positions, runs, config
```

The Next.js frontend reads directly from Postgres over Drizzle. No separate API layer. Deployed on Vercel serverless with cron, scales to zero between cycles.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14, App Router, TypeScript |
| UI | Tailwind CSS, shadcn/ui, Recharts |
| Database | Neon PostgreSQL, Drizzle ORM |
| AI | Gemini 2.5 Flash via Google AI Studio |
| Market Data (display) | Gemini Prediction Markets API |
| Market Data (trading) | Polymarket Gamma API |
| Trade Execution | `@polymarket/clob-client`, Polygon chain 137 |
| News | NewsAPI, `rss-parser`, Google News RSS proxy |
| Hosting | Vercel serverless, cron, CDN |

---

## Known Limitations

**Live mode requires real money.** Paper mode is the default and needs no wallet. Live trading requires a funded Polygon wallet with bridged USDC and a valid private key in `POLYMARKET_PRIVATE_KEY`.

**Gemini PM is display-only.** The Gemini Prediction Markets API has no order execution endpoint. EdgeRunner uses it for the Markets browser and Compare divergence scanner. Polymarket handles all trading.

**Free tier rate limits shape cycle behavior.** Gemini 2.5 Flash allows 15 RPM on the free tier. The agent caps probability estimation at 15 calls per cycle with a concurrency of 5 to stay within it. NewsAPI allows 100 requests per day total, so the agent runs all 7 category fetches per cycle (7 requests out of 100 daily).

**RSS feeds for Reuters and AP are proxied.** The original `feeds.reuters.com` and `feeds.apnews.com` addresses no longer exist. The agent uses Google News RSS search filtered to each outlet, which introduces minor latency but covers the same content.

**Cross-platform matching is keyword-based.** The news-to-market matching uses keyword overlap extracted by Gemini, not semantic embeddings. Some paired markets will be approximate. Polymarket's Gamma API also returns no category field, so categories are inferred via regex rules.

**Calibration data builds slowly.** Win rate, Brier score, and expected vs. actual probability comparisons only become meaningful after enough markets resolve. Day one the backtest page is empty.

---

*Questions or issues: open a GitHub issue.*

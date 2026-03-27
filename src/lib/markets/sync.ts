import type { GeminiEvent, GeminiContract } from './gemini';
import { fetchGeminiOrderbook } from './gemini';
import type { PolymarketMarket } from './polymarket';
import { parseOutcomePrices } from './polymarket';
import type { NormalizedMarket } from './types';

export type { NormalizedMarket };

// ── Gemini normalization ────────────────────────────────────────────────────

export async function normalizeGeminiEvent(
  event: GeminiEvent,
  contract: GeminiContract
): Promise<NormalizedMarket> {
  let bestBid = contract.prices.bestBid ? parseFloat(contract.prices.bestBid) : null;
  let bestAsk = contract.prices.bestAsk ? parseFloat(contract.prices.bestAsk) : null;

  // If no bid/ask on contract, fetch order book
  if (!bestBid || !bestAsk) {
    try {
      const book = await fetchGeminiOrderbook(contract.instrumentSymbol);
      bestBid = book.bids[0] ? parseFloat(book.bids[0].price) : null;
      bestAsk = book.asks[0] ? parseFloat(book.asks[0].price) : null;
    } catch {
      // Order book unavailable — skip
    }
  }

  const midPrice = bestBid && bestAsk ? (bestBid + bestAsk) / 2 : null;
  const spread = bestBid && bestAsk ? bestAsk - bestBid : null;

  return {
    id: contract.instrumentSymbol,
    source: 'gemini',
    question: `${event.title} — ${contract.label}`,
    category: event.category || null,
    endDate: event.resolvedAt ? new Date(event.resolvedAt) : null,
    liquidity: event.liquidity ? parseFloat(event.liquidity) : null,
    bestBid,
    bestAsk,
    midPrice,
    spread,
    impliedProb: midPrice,
    rawData: { event, contract },
  };
}

// ── Polymarket category inference ────────────────────────────────────────────
// Gamma API returns no category field — derive from slug + question keywords.

const CATEGORY_RULES: Array<{ keywords: RegExp; category: string }> = [
  { keywords: /bitcoin|btc|ethereum|eth|solana|sol|crypto|defi|nft|xrp|doge|altcoin|stablecoin|blockchain/i, category: 'Crypto' },
  { keywords: /trump|biden|harris|election|president|congress|senate|democrat|republican|vote|ballot|governor|mayor|parliament|minister|legislation|policy|tariff|sanction/i, category: 'Politics' },
  { keywords: /nba|nfl|nhl|mlb|fifa|soccer|football|basketball|tennis|golf|formula|f1|world.?cup|super.?bowl|championship|playoffs|olympic|league|tournament|match|game\b/i, category: 'Sports' },
  { keywords: /oscar|grammy|emmy|movie|film|album|artist|music|song|netflix|spotify|box.?office|celebrity|award/i, category: 'Entertainment' },
  { keywords: /fed|federal.?reserve|interest.?rate|inflation|gdp|recession|s&p|nasdaq|dow|stock|ipo|merger|acquisition|earnings/i, category: 'Finance' },
  { keywords: /war|ceasefire|military|nato|russia|ukraine|china|taiwan|israel|gaza|iran|nuclear|sanction|conflict/i, category: 'World Events' },
  { keywords: /nasa|spacex|rocket|launch|ai\b|openai|gpt|llm|apple|google|microsoft|tech|software|hardware/i, category: 'Science & Tech' },
];

function inferPolymarketCategory(slug: string, question: string): string | null {
  const text = `${slug} ${question}`;
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.test(text)) return rule.category;
  }
  return null;
}

// ── Polymarket normalization ─────────────────────────────────────────────────

export function normalizePolymarketMarket(market: PolymarketMarket): NormalizedMarket {
  const prices = parseOutcomePrices(market);
  const bestBid = market.bestBid ?? prices.yes - 0.01;
  const bestAsk = market.bestAsk ?? prices.yes + 0.01;
  const spread = market.spread ?? bestAsk - bestBid;
  const midPrice = (bestBid + bestAsk) / 2;

  return {
    id: market.conditionId,
    source: 'polymarket' as const,
    question: market.question,
    category: market.events?.[0]?.category ?? inferPolymarketCategory(market.slug, market.question),
    endDate: market.endDateIso ? new Date(market.endDateIso) : null,
    liquidity: parseFloat(market.liquidity) || null,
    bestBid,
    bestAsk,
    midPrice,
    spread,
    impliedProb: midPrice,
    rawData: market,
  };
}

export function normalizePolymarketMarkets(markets: PolymarketMarket[]): NormalizedMarket[] {
  return markets
    .filter(m => m.active && !m.closed && !m.archived)
    .map(normalizePolymarketMarket);
}

export async function normalizeGeminiEvents(events: GeminiEvent[], maxContractsPerEvent = 3): Promise<NormalizedMarket[]> {
  const results: NormalizedMarket[] = [];
  for (const event of events) {
    let count = 0;
    for (const contract of event.contracts) {
      if (count >= maxContractsPerEvent) break;
      try {
        results.push(await normalizeGeminiEvent(event, contract));
        count++;
      } catch (err) {
        console.error(`Failed to normalize ${contract.instrumentSymbol}:`, err);
      }
    }
  }
  return results;
}

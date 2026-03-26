import type { GeminiEvent, GeminiContract } from './gemini';
import { fetchGeminiOrderbook } from './gemini';

export interface NormalizedMarket {
  id: string;                  // Gemini instrumentSymbol
  source: 'gemini';
  question: string;
  category: string | null;
  endDate: Date | null;
  liquidity: number | null;
  bestBid: number | null;
  bestAsk: number | null;
  midPrice: number | null;
  spread: number | null;
  impliedProb: number | null;
  rawData: object;
}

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

export async function normalizeGeminiEvents(events: GeminiEvent[]): Promise<NormalizedMarket[]> {
  const results: NormalizedMarket[] = [];
  for (const event of events) {
    for (const contract of event.contracts) {
      try {
        results.push(await normalizeGeminiEvent(event, contract));
      } catch (err) {
        console.error(`Failed to normalize ${contract.instrumentSymbol}:`, err);
      }
    }
  }
  return results;
}

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { fetchGeminiEvents } from '@/lib/markets/gemini';
import { fetchActiveMarkets, parseOutcomePrices } from '@/lib/markets/polymarket';

// ── Types ──────────────────────────────────────────────────────────────────

export interface ComparePair {
  geminiId: string;
  geminiTitle: string;
  geminiTicker: string;
  geminiContractLabel: string; // e.g. "Detroit" or "YES"
  geminiPrice: number;         // 0–1 probability
  polymarketId: string;
  polymarketQuestion: string;
  polymarketSlug: string;
  polymarketPrice: number;     // 0–1 probability
  delta: number;               // absolute divergence
}

// ── Keyword matching ───────────────────────────────────────────────────────

const STOPWORDS = new Set([
  'will', 'the', 'this', 'that', 'with', 'from', 'have', 'been', 'does',
  'when', 'what', 'which', 'were', 'they', 'their', 'then', 'than', 'them',
  'who', 'how', 'are', 'for', 'not', 'but', 'and', 'its', 'has', 'had',
  'was', 'can', 'may', 'would', 'could', 'should', 'next', 'last',
  'more', 'into', 'over', 'first', 'after', 'about', 'before', 'under',
  'other', 'each', 'most', 'some', 'such', 'only', 'also', 'back', 'any',
  'these', 'those', 'being', 'both', 'used', 'using', 'year', 'date',
  'least', 'most', 'many', 'much', 'very', 'just', 'make', 'take', 'come',
]);

function extractKeywords(text: string): Set<string> {
  return new Set(
    text.toLowerCase()
      .split(/\W+/)
      .filter(w => w.length >= 4 && !STOPWORDS.has(w))
  );
}

function keywordOverlap(a: Set<string>, b: Set<string>): number {
  return Array.from(a).filter(w => b.has(w)).length;
}

// Normalize a price to 0–1 range (some APIs return 0–100)
function normalizePrice(v: number): number {
  return v > 1 ? v / 100 : v;
}

// ── Route ──────────────────────────────────────────────────────────────────

export async function GET() {
  try {
    const [geminiRes, polymarkets] = await Promise.all([
      fetchGeminiEvents({ status: ['active'], limit: 100 }),
      fetchActiveMarkets({ limit: 100 }),
    ]);

    // Pre-compute Polymarket YES prices and keywords.
    // Skip near-settled markets (price < 2% or > 98%) — game is already decided.
    const polyItems = polymarkets
      .filter(m => m.active && !m.closed && !m.archived)
      .map(m => {
        const prices = parseOutcomePrices(m);
        const rawPrice =
          m.bestBid != null && m.bestAsk != null
            ? (m.bestBid + m.bestAsk) / 2
            : prices.yes;
        return {
          market: m,
          price: normalizePrice(rawPrice),
          keywords: extractKeywords(m.question),
        };
      })
      .filter(item => item.price >= 0.02 && item.price <= 0.98);

    const pairs: ComparePair[] = [];

    for (const event of geminiRes.data) {
      // Gemini uses named-outcome contracts (team names, player names), not YES/NO.
      // Limit to 2-contract binary events for meaningful 1:1 price comparison.
      if (event.contracts.length !== 2) continue;

      // Use contract[0] as the primary outcome to price.
      const primaryContract = event.contracts[0];

      // Derive mid price from buy/sell quotes; fall back to lastTradePrice.
      const buyYes = parseFloat(primaryContract.prices.buy.yes);
      const sellYes = parseFloat(primaryContract.prices.sell.yes);
      let geminiRaw: number | null = null;
      if (!isNaN(buyYes) && !isNaN(sellYes) && buyYes > 0 && sellYes > 0) {
        geminiRaw = (buyYes + sellYes) / 2;
      } else if (primaryContract.prices.lastTradePrice) {
        geminiRaw = parseFloat(primaryContract.prices.lastTradePrice);
      }
      if (geminiRaw === null || isNaN(geminiRaw)) continue;
      const geminiPrice = normalizePrice(geminiRaw);

      // Skip near-settled Gemini contracts too
      if (geminiPrice < 0.02 || geminiPrice > 0.98) continue;

      const geminiKeywords = extractKeywords(event.title);
      if (geminiKeywords.size < 2) continue;

      // Find the best-matching Polymarket market (minimum 2 keyword overlaps)
      let bestMatch: (typeof polyItems)[0] | null = null;
      let bestOverlap = 1; // require at least 2 overlaps to qualify

      for (const item of polyItems) {
        const overlap = keywordOverlap(geminiKeywords, item.keywords);
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          bestMatch = item;
        }
      }

      if (!bestMatch) continue;

      const delta = Math.abs(geminiPrice - bestMatch.price);
      if (delta < 0.02) continue; // filter divergences below 2%

      pairs.push({
        geminiId: event.id,
        geminiTitle: event.title,
        geminiTicker: event.ticker,
        geminiContractLabel: primaryContract.label,
        geminiPrice,
        polymarketId: bestMatch.market.conditionId,
        polymarketQuestion: bestMatch.market.question,
        polymarketSlug: bestMatch.market.slug,
        polymarketPrice: bestMatch.price,
        delta,
      });
    }

    // Sort by divergence descending, cap at 20
    pairs.sort((a, b) => b.delta - a.delta);

    return NextResponse.json(pairs.slice(0, 20));
  } catch (err) {
    console.error('[compare] Error:', err);
    return NextResponse.json(
      { error: 'Failed to fetch comparison data' },
      { status: 500 },
    );
  }
}

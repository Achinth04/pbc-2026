import axios from 'axios';

const GAMMA = 'https://gamma-api.polymarket.com';

// ── Types ──────────────────────────────────────────────────────────────────

export interface PolymarketMarket {
  id: string;
  question: string;
  conditionId: string;
  slug: string;
  resolutionSource: string;
  endDateIso: string;
  category: string | null;   // not returned by /markets — use events[0].category instead
  events: Array<{ category: string | null }>;
  active: boolean;
  closed: boolean;
  archived: boolean;
  clobTokenIds: string;         // JSON string: "[yesTokenId, noTokenId]"
  negRisk: boolean;
  orderMinSize: number;         // minimum order size in USD
  orderPriceMinTickSize: number; // minimum price tick (e.g. 0.001)
  outcomePrices: string;        // JSON string: '["0.65", "0.35"]' YES/NO
  volume: string;
  liquidity: string;
  image: string;
  // Pre-computed price fields from Gamma API (numbers, not strings)
  bestBid: number | null;
  bestAsk: number | null;
  spread: number | null;
  lastTradePrice: number | null;
}

export interface PolymarketMarketsParams {
  limit?: number;
  offset?: number;
  closed?: boolean;
}

// ── Endpoints ──────────────────────────────────────────────────────────────

// 1. List active markets (closed=false by default)
export async function fetchActiveMarkets(
  params?: PolymarketMarketsParams,
): Promise<PolymarketMarket[]> {
  const res = await axios.get(`${GAMMA}/markets`, {
    params: {
      closed: params?.closed ?? false,
      order: 'volume24hr',
      ascending: false,
      ...(params?.limit !== undefined && { limit: params.limit }),
      ...(params?.offset !== undefined && { offset: params.offset }),
    },
  });
  return res.data;
}

// 2. Fetch a single market by conditionId
export async function fetchMarketByCondition(
  conditionId: string,
): Promise<PolymarketMarket | null> {
  const res = await axios.get(`${GAMMA}/markets?condition_ids=${encodeURIComponent(conditionId)}`);
  const markets: PolymarketMarket[] = res.data;
  return markets[0] ?? null;
}

// ── Helpers ────────────────────────────────────────────────────────────────

// Parse outcomePrices JSON string to { yes, no } floats
export function parseOutcomePrices(market: PolymarketMarket): {
  yes: number;
  no: number;
} {
  const prices: string[] = JSON.parse(market.outcomePrices);
  const [yes, no] = prices.map(parseFloat);
  return { yes: yes ?? 0, no: no ?? 0 };
}

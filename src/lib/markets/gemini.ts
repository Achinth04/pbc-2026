import axios from 'axios';

const BASE = 'https://api.gemini.com';

// ── Types ──────────────────────────────────────────────────────────────────

export interface GeminiContractPrices {
  buy: { yes: string; no: string };
  sell: { yes: string; no: string };
  bestBid: string | null;
  bestAsk: string | null;
  lastTradePrice: string | null;
}

export interface GeminiContract {
  id: string;
  label: string;           // "YES" or "NO"
  instrumentSymbol: string; // used for orderbook/ticker calls
  prices: GeminiContractPrices;
}

export interface GeminiEvent {
  id: string;
  title: string;
  ticker: string;
  category: string;
  status: 'active' | 'closed' | 'settled';
  liquidity: string;
  contracts: GeminiContract[];
  createdAt: string;
  resolvedAt: string | null;
}

export interface GeminiEventsResponse {
  data: GeminiEvent[];
  pagination: { limit: number; offset: number; total: number };
}

export interface GeminiOrderbook {
  bids: Array<{ price: string; amount: string }>;
  asks: Array<{ price: string; amount: string }>;
}

export interface GeminiTicker {
  bid: string;
  ask: string;
  last: string;
  volume: Record<string, string>;
}

export interface GeminiTickerV2 {
  symbol: string;
  open: string;
  high: string;
  low: string;
  close: string;
  changes: string[];
  bid: string;
  ask: string;
}

// ── Endpoints ──────────────────────────────────────────────────────────────

// 1. List active events
export async function fetchGeminiEvents(params?: {
  status?: string[];
  category?: string[];
  limit?: number;
}): Promise<GeminiEventsResponse> {
  const res = await axios.get(`${BASE}/v1/prediction-markets/events`, {
    params: {
      ...(params?.status && { 'status[]': params.status }),
      ...(params?.category && { 'category[]': params.category }),
      ...(params?.limit && { limit: params.limit }),
    },
  });
  return res.data;
}

// 2. Newly listed events
export async function fetchNewlyListed(params?: {
  limit?: number;
}): Promise<GeminiEventsResponse> {
  const res = await axios.get(`${BASE}/v1/prediction-markets/events/newly-listed`, {
    params: params?.limit ? { limit: params.limit } : undefined,
  });
  return res.data;
}

// 3. Recently settled events
export async function fetchRecentlySettled(params?: {
  limit?: number;
}): Promise<GeminiEventsResponse> {
  const res = await axios.get(`${BASE}/v1/prediction-markets/events/recently-settled`, {
    params: params?.limit ? { limit: params.limit } : undefined,
  });
  return res.data;
}

// 4. Single event by ticker
export async function fetchGeminiEvent(ticker: string): Promise<GeminiEvent> {
  const res = await axios.get(`${BASE}/v1/prediction-markets/events/${ticker}`);
  return res.data;
}

// 5. List categories
export async function fetchCategories(): Promise<{ categories: string[] }> {
  const res = await axios.get(`${BASE}/v1/prediction-markets/categories`);
  return res.data;
}

// 6. Orderbook for a contract instrument
// e.g. instrumentSymbol = "GEMI-FEDJAN26-DN25"
export async function fetchGeminiOrderbook(instrumentSymbol: string): Promise<GeminiOrderbook> {
  const res = await axios.get(`${BASE}/v1/book/${instrumentSymbol}`);
  return res.data;
}

// 7. Public ticker (live bid/ask/last)
export async function fetchGeminiTicker(instrumentSymbol: string): Promise<GeminiTicker> {
  const res = await axios.get(`${BASE}/v1/pubticker/${instrumentSymbol}`);
  return res.data;
}

// 8. Ticker V2 (OHLC + changes)
export async function fetchGeminiTickerV2(instrumentSymbol: string): Promise<GeminiTickerV2> {
  const res = await axios.get(`${BASE}/v2/ticker/${instrumentSymbol}`);
  return res.data;
}

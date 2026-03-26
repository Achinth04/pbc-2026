export interface NormalizedMarket {
  id: string;
  source: 'gemini' | 'polymarket';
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

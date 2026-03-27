import { matchNewsToMarkets } from '@/lib/ai/gemini-flash';
import type { NormalizedMarket } from '@/lib/markets/types';

export interface NewsItem {
  id: string;
  title: string;
  description: string | null;
}

export interface NewsRelevance {
  relevanceScore: number;
  reasoning: string;
}

export interface MarketWithNews {
  market: NormalizedMarket;
  newsItems: NewsItem[];
  newsIds: string[];
  // per-newsId relevance data from the AI matcher
  newsRelevance: Map<string, NewsRelevance>;
}

// Run one batch of news against all markets, return grouped results
async function matchSingleBatch(
  newsBatch: NewsItem[],
  markets: NormalizedMarket[]
): Promise<MarketWithNews[]> {
  const headlines = newsBatch.map(n => n.title);
  const questions = markets.map(m => m.question);

  const matches = await matchNewsToMarkets({ newsHeadlines: headlines, marketQuestions: questions });

  const marketNewsMap = new Map<number, { items: NewsItem[]; relevance: Map<string, NewsRelevance> }>();
  for (const match of matches) {
    if (
      match.relevanceScore >= 0.3 &&
      match.newsIndex >= 0 && match.newsIndex < newsBatch.length &&
      match.marketIndex >= 0 && match.marketIndex < markets.length
    ) {
      const newsItem = newsBatch[match.newsIndex];
      const existing = marketNewsMap.get(match.marketIndex) ?? { items: [] as NewsItem[], relevance: new Map<string, NewsRelevance>() };
      existing.items.push(newsItem);
      existing.relevance.set(newsItem.id, { relevanceScore: match.relevanceScore, reasoning: match.reasoning });
      marketNewsMap.set(match.marketIndex, existing);
    }
  }

  return Array.from(marketNewsMap.entries()).map(([marketIdx, { items, relevance }]) => ({
    market: markets[marketIdx],
    newsItems: items,
    newsIds: items.map(n => n.id),
    newsRelevance: relevance,
  }));
}

// Step 1: Find which news articles relate to which markets.
// Splits news into parallel batches of `batchSize` to reduce prompt size and latency.
export async function matchNewsToMarketsInBatch(
  news: NewsItem[],
  markets: NormalizedMarket[],
  batchSize = 25
): Promise<MarketWithNews[]> {
  if (news.length === 0 || markets.length === 0) return [];

  // Split news into batches and run in parallel
  const batches: NewsItem[][] = [];
  for (let i = 0; i < news.length; i += batchSize) {
    batches.push(news.slice(i, i + batchSize));
  }

  const batchResults = await Promise.all(batches.map(batch => matchSingleBatch(batch, markets)));

  // Merge results across batches — combine newsItems for the same market
  const merged = new Map<string, MarketWithNews>();
  for (const results of batchResults) {
    for (const result of results) {
      const existing = merged.get(result.market.id);
      if (existing) {
        existing.newsItems.push(...result.newsItems);
        existing.newsIds.push(...result.newsIds);
        result.newsRelevance.forEach((v, k) => existing.newsRelevance.set(k, v));
      } else {
        const copiedRelevance = new Map<string, NewsRelevance>();
        result.newsRelevance.forEach((v, k) => copiedRelevance.set(k, v));
        merged.set(result.market.id, { ...result, newsRelevance: copiedRelevance });
      }
    }
  }

  return Array.from(merged.values());
}

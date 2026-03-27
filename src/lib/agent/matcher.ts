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

// Step 1: Find which news articles relate to which markets
export async function matchNewsToMarketsInBatch(
  news: NewsItem[],
  markets: NormalizedMarket[]
): Promise<MarketWithNews[]> {
  if (news.length === 0 || markets.length === 0) return [];

  const headlines = news.map(n => n.title);
  const questions = markets.map(m => m.question);

  const matches = await matchNewsToMarkets({ newsHeadlines: headlines, marketQuestions: questions });

  // Group matches by market, preserving per-pair relevance + reasoning
  const marketNewsMap = new Map<number, { items: NewsItem[]; relevance: Map<string, NewsRelevance> }>();
  for (const match of matches) {
    if (match.relevanceScore >= 0.3) {
      const newsItem = news[match.newsIndex];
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

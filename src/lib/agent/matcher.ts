import { matchNewsToMarkets } from '@/lib/ai/gemini-flash';
import type { NormalizedMarket } from '@/lib/markets/types';

export interface NewsItem {
  id: string;
  title: string;
  description: string | null;
}

export interface MarketWithNews {
  market: NormalizedMarket;
  newsItems: NewsItem[];
  newsIds: string[];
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

  // Group matches by market
  const marketNewsMap = new Map<number, NewsItem[]>();
  for (const match of matches) {
    if (match.relevanceScore >= 0.3) {
      const existing = marketNewsMap.get(match.marketIndex) || [];
      existing.push(news[match.newsIndex]);
      marketNewsMap.set(match.marketIndex, existing);
    }
  }

  return Array.from(marketNewsMap.entries()).map(([marketIdx, newsItems]) => ({
    market: markets[marketIdx],
    newsItems,
    newsIds: newsItems.map(n => n.id),
  }));
}

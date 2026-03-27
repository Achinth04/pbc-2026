import { estimateProbability } from '@/lib/ai/gemini-flash';
import type { MarketWithNews } from './matcher';

export type MarketEstimate = MarketWithNews & {
  aiProb: number;
  confidence: number;
  reasoning: string;
};

// Step 2: For each matched market, estimate probability
export async function estimateAllProbabilities(
  matches: MarketWithNews[],
  maxCalls = 15  // Paid plan: high RPM limit
): Promise<MarketEstimate[]> {
  const toProcess = matches.slice(0, maxCalls);
  const results: MarketEstimate[] = [];

  for (const match of toProcess) {
    try {
      const estimate = await estimateProbability({
        marketQuestion: match.market.question,
        currentMarketProb: match.market.impliedProb || 0.5,
        relevantNews: match.newsItems.map(n => n.title + (n.description ? ': ' + n.description : '')),
        marketEndDate: match.market.endDate?.toISOString() || 'unknown',
      });

      results.push({
        ...match,
        aiProb: estimate.probability,
        confidence: estimate.confidence,
        reasoning: estimate.reasoning,
      });

      // Small delay to avoid burst throttling
      await new Promise(r => setTimeout(r, 500));
    } catch (err) {
      console.error(`AI estimation failed for ${match.market.id}:`, err);
    }
  }

  return results;
}

import { estimateProbability } from '@/lib/ai/gemini-flash';
import type { MarketWithNews } from './matcher';

export type MarketEstimate = MarketWithNews & {
  aiProb: number;
  confidence: number;
  reasoning: string;
};

// Step 2: For each matched market, estimate probability (parallel, concurrency=5)
export async function estimateAllProbabilities(
  matches: MarketWithNews[],
  maxCalls = 15,
  concurrency = 5
): Promise<MarketEstimate[]> {
  const toProcess = matches.slice(0, maxCalls);
  const results: MarketEstimate[] = [];

  for (let i = 0; i < toProcess.length; i += concurrency) {
    const batch = toProcess.slice(i, i + concurrency);
    const settled = await Promise.allSettled(
      batch.map(match =>
        estimateProbability({
          marketQuestion: match.market.question,
          currentMarketProb: match.market.impliedProb || 0.5,
          relevantNews: match.newsItems.map(n => n.title + (n.description ? ': ' + n.description : '')),
          marketEndDate: match.market.endDate?.toISOString() || 'unknown',
        }).then(estimate => ({
          ...match,
          aiProb: estimate.probability,
          confidence: estimate.confidence,
          reasoning: estimate.reasoning,
        }))
      )
    );

    for (const r of settled) {
      if (r.status === 'fulfilled') {
        results.push(r.value);
      } else {
        const msg = r.reason instanceof Error ? r.reason.message : String(r.reason);
        console.warn(`AI estimation failed: ${msg}`);
      }
    }
  }

  return results;
}

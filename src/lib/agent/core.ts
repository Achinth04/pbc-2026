import { db } from '@/lib/db';
import { agentRuns, agentConfig, newsArticles, markets, newsMarketLinks, tradeSignals } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { ingestNews } from '@/lib/news/aggregator';
import { matchNewsToMarketsInBatch } from '@/lib/agent/matcher';
import { estimateAllProbabilities } from '@/lib/agent/estimator';
import { scoreEdge } from '@/lib/agent/edge';
import { executeTrade } from '@/lib/agent/executor';
import { fetchGeminiEvents, fetchNewlyListed } from '@/lib/markets/gemini';
import { normalizeGeminiEvents, normalizePolymarketMarkets } from '@/lib/markets/sync';
import { fetchActiveMarkets } from '@/lib/markets/polymarket';
import type { NormalizedMarket } from '@/lib/markets/sync';

export async function runAgentCycle(): Promise<{ runId: string; tradesExecuted: number }> {
  const runId = randomUUID();
  const startedAt = new Date();

  await db.insert(agentRuns).values({ id: runId, status: 'running', startedAt });

  try {
    const config = await db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') });

    // STEP 1: Ingest news
    const newsCount = await ingestNews();

    // STEP 2: Fetch markets from Gemini (analytics) + Polymarket (trading)
    // Gemini PM has no execution API — markets stored for analytics/dashboard only.
    // All matching, signals, and trades use Polymarket markets exclusively.
    const [geminiEvents, newlyListed, polymarkets] = await Promise.allSettled([
      fetchGeminiEvents(),
      fetchNewlyListed(),
      fetchActiveMarkets({ limit: 200 }),
    ]);

    const geminiMarkets: NormalizedMarket[] = [];
    if (geminiEvents.status === 'fulfilled') {
      geminiMarkets.push(...await normalizeGeminiEvents(geminiEvents.value.data));
    }
    if (newlyListed.status === 'fulfilled') {
      geminiMarkets.push(...await normalizeGeminiEvents(newlyListed.value.data));
    }
    const polyMarkets: NormalizedMarket[] =
      polymarkets.status === 'fulfilled' ? normalizePolymarketMarkets(polymarkets.value) : [];

    // All markets go into DB (Gemini for analytics, Polymarket for trading)
    const normalizedMarkets: NormalizedMarket[] = [
      ...geminiMarkets.slice(0, 100),
      ...polyMarkets,
    ];

    // STEP 3: Upsert markets to DB
    for (const market of normalizedMarkets) {
      await db.insert(markets).values({
        id: market.id,
        source: market.source,
        question: market.question,
        category: market.category,
        endDate: market.endDate,
        liquidity: market.liquidity,
        active: true,
        rawData: market.rawData,
        updatedAt: new Date(),
      }).onConflictDoUpdate({ target: markets.id, set: { updatedAt: new Date(), active: true, category: market.category, liquidity: market.liquidity } });
    }

    // STEP 4: Fetch unprocessed news from DB
    const unprocessedNews = await db.query.newsArticles.findMany({
      where: eq(newsArticles.processed, false),
      limit: 100,
    });

    const newsItems = unprocessedNews.map(n => ({
      id: n.id,
      title: n.title,
      description: n.description,
    }));

    // STEP 5: AI match news to Polymarket markets only (Gemini has no execution API)
    const matches = await matchNewsToMarketsInBatch(newsItems, polyMarkets);

    // STEP 6: Save news-market links
    for (const match of matches) {
      for (const newsId of match.newsIds) {
        const rel = match.newsRelevance.get(newsId);
        await db.insert(newsMarketLinks).values({
          id: randomUUID(),
          newsId,
          marketId: match.market.id,
          relevanceScore: rel?.relevanceScore ?? 0.5,
          aiReasoning: rel?.reasoning ?? null,
          createdAt: new Date(),
        }).onConflictDoNothing();
      }
    }

    // STEP 7: Estimate probabilities
    const estimations = await estimateAllProbabilities(matches);

    // STEP 8: Score edge and generate signals
    let tradesExecuted = 0;
    for (const est of estimations) {
      const edgeResult = await scoreEdge({
        aiProbability: est.aiProb,
        marketProbability: est.market.impliedProb ?? 0.5,
        confidence: est.confidence,
      }, config?.bankroll ?? 1000);

      const signalId = randomUUID();
      await db.insert(tradeSignals).values({
        id: signalId,
        agentRunId: runId,
        marketId: est.market.id,
        triggerArticleId: est.newsIds[0] ?? null,
        marketPrice: est.market.impliedProb ?? 0.5,
        aiProbability: est.aiProb,
        confidence: est.confidence,
        adjustedProbability: edgeResult.pAdjusted,
        edge: edgeResult.edge,
        edgeAbs: Math.abs(edgeResult.edge),
        side: edgeResult.direction,                                              // 'YES' | 'NO'
        kellyFraction: edgeResult.kellyFraction,
        halfKelly: edgeResult.kellyFraction * (config?.kellyMultiplier ?? 0.5),
        recommendedBetSize: edgeResult.recommendedBet,
        action: edgeResult.action === 'buy' ? 'TRADE' : 'SKIP',
        skipReason: edgeResult.blockReason ?? null,
      });

      // STEP 9: Execute trade if signal says buy
      if (edgeResult.action === 'buy') {
        await executeTrade({
          marketId: est.market.id,
          signalId,
          direction: edgeResult.direction,   // 'YES' | 'NO'
          size: edgeResult.recommendedBet,
          price: edgeResult.pAdjusted,
        });
        tradesExecuted++;
      }
    }

    // Mark news as processed
    for (const n of unprocessedNews) {
      await db.update(newsArticles).set({ processed: true }).where(eq(newsArticles.id, n.id));
    }

    // Complete run
    await db.update(agentRuns).set({
      status: 'completed',
      completedAt: new Date(),
      newsIngested: newsCount,
      marketsScanned: normalizedMarkets.length,
      signalsGenerated: estimations.length,
      tradesExecuted,
      durationMs: Date.now() - startedAt.getTime(),
    }).where(eq(agentRuns.id, runId));

    return { runId, tradesExecuted };

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    await db.update(agentRuns).set({
      status: 'failed',
      completedAt: new Date(),
      errors: [errorMessage],
    }).where(eq(agentRuns.id, runId));
    throw err;
  }
}

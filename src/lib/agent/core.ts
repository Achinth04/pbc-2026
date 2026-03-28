import { db } from '@/lib/db';
import { agentRuns, agentConfig, newsArticles, markets, newsMarketLinks, tradeSignals } from '@/lib/schema';
import { eq, sql } from 'drizzle-orm';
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

const log = (step: string, msg: string) => console.log(`[${new Date().toISOString()}] [${step}] ${msg}`);

export interface AgentStepEvent {
  step: number;
  totalSteps: number;
  label: string;
  status: 'running' | 'completed' | 'error';
  detail?: string;
  counts?: {
    newsIngested?: number;
    marketsScanned?: number;
    signalsGenerated?: number;
    tradesExecuted?: number;
  };
}

export type StepCallback = (event: AgentStepEvent) => void;

export async function runAgentCycle(
  _unused?: undefined,
  onStep?: StepCallback
): Promise<{ runId: string; tradesExecuted: number }> {
  const runId = randomUUID();
  const startedAt = new Date();
  log('INIT', `run ${runId} started`);

  await db.insert(agentRuns).values({ id: runId, status: 'running', startedAt });

  try {
    const config = await db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') });
    log('INIT', `bankroll=$${config?.bankroll ?? 1000}, kellyMult=${config?.kellyMultiplier ?? 0.5}`);

    // STEP 1: Ingest news from NewsAPI + RSS (BBC, Reuters, AP)
    onStep?.({ step: 1, totalSteps: 9, label: 'Ingesting news', status: 'running', detail: 'NewsAPI + RSS feeds' });
    log('STEP 1', 'ingesting news...');
    const newsCount = await ingestNews();
    log('STEP 1', `saved ${newsCount} new articles`);
    onStep?.({ step: 1, totalSteps: 9, label: 'Ingesting news', status: 'completed', detail: `${newsCount} articles saved`, counts: { newsIngested: newsCount } });

    // STEP 2: Fetch markets from Gemini PM API + Polymarket Gamma API
    // Gemini PM has no execution API — markets stored for analytics/dashboard only.
    // All matching, signals, and trades use Polymarket markets exclusively.
    onStep?.({ step: 2, totalSteps: 9, label: 'Fetching markets', status: 'running', detail: 'Gemini + Polymarket APIs' });
    log('STEP 2', 'fetching markets (Gemini analytics + Polymarket trading)...');
    const [geminiEvents, newlyListed, polymarkets] = await Promise.allSettled([
      fetchGeminiEvents(),
      fetchNewlyListed(),
      fetchActiveMarkets({ limit: 200 }),
    ]);

    const geminiMarkets: NormalizedMarket[] = [];
    if (geminiEvents.status === 'fulfilled') {
      const normalized = await normalizeGeminiEvents(geminiEvents.value.data);
      geminiMarkets.push(...normalized);
      log('STEP 2', `Gemini events: ${geminiEvents.value.data.length} events → ${normalized.length} contracts`);
    } else {
      log('STEP 2', `Gemini events fetch failed: ${geminiEvents.reason}`);
    }
    if (newlyListed.status === 'fulfilled') {
      const normalized = await normalizeGeminiEvents(newlyListed.value.data);
      geminiMarkets.push(...normalized);
      log('STEP 2', `Gemini newly listed: ${newlyListed.value.data.length} events → ${normalized.length} contracts`);
    } else {
      log('STEP 2', `Gemini newly-listed fetch failed: ${newlyListed.reason}`);
    }
    const polyMarkets: NormalizedMarket[] =
      polymarkets.status === 'fulfilled' ? normalizePolymarketMarkets(polymarkets.value) : [];
    if (polymarkets.status === 'fulfilled') {
      log('STEP 2', `Polymarket: ${polymarkets.value.length} raw → ${polyMarkets.length} active markets`);
    } else {
      log('STEP 2', `Polymarket fetch failed: ${polymarkets.reason}`);
    }

    // All markets go into DB (Gemini for analytics, Polymarket for trading)
    const normalizedMarkets: NormalizedMarket[] = [
      ...geminiMarkets.slice(0, 100),
      ...polyMarkets,
    ];
    log('STEP 2', `total markets to upsert: ${normalizedMarkets.length} (${geminiMarkets.slice(0,100).length} Gemini + ${polyMarkets.length} Polymarket)`);
    onStep?.({ step: 2, totalSteps: 9, label: 'Fetching markets', status: 'completed', detail: `${normalizedMarkets.length} markets`, counts: { marketsScanned: normalizedMarkets.length } });

    // STEP 3: Upsert markets to DB in batches of 50
    onStep?.({ step: 3, totalSteps: 9, label: 'Saving markets to DB', status: 'running', detail: `${normalizedMarkets.length} markets` });
    log('STEP 3', `upserting ${normalizedMarkets.length} markets to DB...`);
    const MARKET_BATCH = 50;
    for (let i = 0; i < normalizedMarkets.length; i += MARKET_BATCH) {
      const batch = normalizedMarkets.slice(i, i + MARKET_BATCH);
      await db.insert(markets).values(
        batch.map(market => ({
          id: market.id,
          source: market.source,
          question: market.question,
          category: market.category,
          endDate: market.endDate,
          liquidity: market.liquidity,
          active: true,
          rawData: market.rawData,
          updatedAt: new Date(),
        }))
      ).onConflictDoUpdate({
        target: markets.id,
        set: {
          updatedAt: new Date(),
          active: true,
          category: sql`excluded.category`,
          liquidity: sql`excluded.liquidity`,
        },
      });
    }
    log('STEP 3', 'markets upserted');
    onStep?.({ step: 3, totalSteps: 9, label: 'Saving markets to DB', status: 'completed' });

    // STEP 4: Fetch unprocessed news from DB
    onStep?.({ step: 4, totalSteps: 9, label: 'Loading unprocessed news', status: 'running' });
    log('STEP 4', 'fetching unprocessed news from DB...');
    const unprocessedNews = await db.query.newsArticles.findMany({
      where: eq(newsArticles.processed, false),
      limit: 100,
    });
    log('STEP 4', `${unprocessedNews.length} unprocessed articles to match`);
    onStep?.({ step: 4, totalSteps: 9, label: 'Loading unprocessed news', status: 'completed', detail: `${unprocessedNews.length} articles` });

    const newsItems = unprocessedNews.map(n => ({
      id: n.id,
      title: n.title,
      description: n.description,
    }));

    // STEP 5: AI match news to Polymarket markets only (Gemini has no execution API)
    const batchSize = 25;
    const numBatches = Math.ceil(newsItems.length / batchSize);
    onStep?.({ step: 5, totalSteps: 9, label: 'AI matching news to markets', status: 'running', detail: `${numBatches} batches` });
    log('STEP 5', `AI matching ${newsItems.length} articles against ${polyMarkets.length} Polymarket markets (${numBatches} parallel batches)...`);
    const matches = await matchNewsToMarketsInBatch(newsItems, polyMarkets, batchSize);
    log('STEP 5', `${matches.length} markets matched with relevant news`);
    onStep?.({ step: 5, totalSteps: 9, label: 'AI matching news to markets', status: 'completed', detail: `${matches.length} markets matched` });
    for (const m of matches) {
      log('STEP 5', `  → "${m.market.question.slice(0, 60)}..." (${m.newsIds.length} articles)`);
    }

    // STEP 6: Save news-market links
    const linkCount = matches.reduce((s, m) => s + m.newsIds.length, 0);
    onStep?.({ step: 6, totalSteps: 9, label: 'Saving news-market links', status: 'running', detail: `${linkCount} links` });
    log('STEP 6', `saving ${linkCount} news-market links...`);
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
    log('STEP 6', 'links saved');
    onStep?.({ step: 6, totalSteps: 9, label: 'Saving news-market links', status: 'completed' });

    // STEP 7: Estimate probabilities
    onStep?.({ step: 7, totalSteps: 9, label: 'Estimating probabilities (AI)', status: 'running', detail: `${matches.length} markets` });
    log('STEP 7', `estimating probabilities for ${matches.length} markets (AI calls)...`);
    const estimations = await estimateAllProbabilities(matches);
    log('STEP 7', `${estimations.length} probability estimates returned`);
    onStep?.({ step: 7, totalSteps: 9, label: 'Estimating probabilities (AI)', status: 'completed', detail: `${estimations.length} estimates` });
    for (const e of estimations) {
      log('STEP 7', `  → "${e.market.question.slice(0, 50)}..." market=${(e.market.impliedProb ?? 0.5 * 100).toFixed(1)}% ai=${(e.aiProb * 100).toFixed(1)}% conf=${(e.confidence * 100).toFixed(0)}%`);
    }

    // STEP 8: Score edge and generate signals
    onStep?.({ step: 8, totalSteps: 9, label: 'Scoring edge & generating signals', status: 'running', detail: `${estimations.length} candidates` });
    log('STEP 8', `scoring edge for ${estimations.length} estimates...`);
    let tradesExecuted = 0;
    for (const est of estimations) {
      const edgeResult = await scoreEdge({
        aiProbability: est.aiProb,
        marketProbability: est.market.impliedProb ?? 0.5,
        confidence: est.confidence,
      }, config?.bankroll ?? 1000);

      log('STEP 8', `  "${est.market.question.slice(0, 50)}..." edge=${(edgeResult.edge * 100).toFixed(1)}% action=${edgeResult.action} side=${edgeResult.direction} bet=$${edgeResult.recommendedBet.toFixed(2)}${edgeResult.blockReason ? ` (${edgeResult.blockReason})` : ''}`);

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
        onStep?.({ step: 9, totalSteps: 9, label: 'Executing trade', status: 'running', detail: `${edgeResult.direction} $${edgeResult.recommendedBet.toFixed(2)}` });
        log('STEP 9', `executing trade: ${est.market.id} ${edgeResult.direction} $${edgeResult.recommendedBet.toFixed(2)} @ ${(edgeResult.pAdjusted * 100).toFixed(1)}%`);
        await executeTrade({
          marketId: est.market.id,
          signalId,
          direction: edgeResult.direction,   // 'YES' | 'NO'
          size: edgeResult.recommendedBet,
          price: edgeResult.pAdjusted,
        });
        tradesExecuted++;
        log('STEP 9', `trade executed (total this run: ${tradesExecuted})`);
        onStep?.({ step: 9, totalSteps: 9, label: 'Executing trade', status: 'completed', counts: { tradesExecuted } });
      }
    }

    onStep?.({ step: 8, totalSteps: 9, label: 'Scoring edge & generating signals', status: 'completed', counts: { signalsGenerated: estimations.length, tradesExecuted } });

    // Mark news as processed
    log('MARK', `marking ${unprocessedNews.length} articles as processed...`);
    for (const n of unprocessedNews) {
      await db.update(newsArticles).set({ processed: true }).where(eq(newsArticles.id, n.id));
    }

    const durationMs = Date.now() - startedAt.getTime();

    // Complete run
    await db.update(agentRuns).set({
      status: 'completed',
      completedAt: new Date(),
      newsIngested: newsCount,
      marketsScanned: normalizedMarkets.length,
      signalsGenerated: estimations.length,
      tradesExecuted,
      durationMs,
    }).where(eq(agentRuns.id, runId));

    log('DONE', `run complete in ${(durationMs / 1000).toFixed(1)}s — news=${newsCount} markets=${normalizedMarkets.length} signals=${estimations.length} trades=${tradesExecuted}`);

    return { runId, tradesExecuted };

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    log('ERROR', errorMessage);
    await db.update(agentRuns).set({
      status: 'failed',
      completedAt: new Date(),
      errors: [errorMessage],
    }).where(eq(agentRuns.id, runId));
    throw err;
  }
}

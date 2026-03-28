import { db } from '../src/lib/db';
import { markets, tradeSignals, agentRuns } from '../src/lib/schema';
import { fetchActiveMarkets, parseOutcomePrices } from '../src/lib/markets/polymarket';
import { randomUUID } from 'crypto';

async function seed() {
  // 1. Fetch real resolved/closed markets from Polymarket Gamma API
  console.log('Fetching closed markets from Polymarket...');
  const closedMarkets = await fetchActiveMarkets({ closed: true, limit: 50 });

  // Filter to only markets that are actually resolved (outcomePrices near 0 or 1)
  const resolved = closedMarkets.filter(m => {
    const prices = parseOutcomePrices(m);
    return prices.yes > 0.95 || prices.yes < 0.05; // clearly resolved
  });

  if (resolved.length === 0) {
    console.log('No resolved markets found from Polymarket API.');
    return;
  }

  const toSeed = resolved.slice(0, 10); // take up to 10
  console.log(`Found ${resolved.length} resolved markets, seeding ${toSeed.length}.\n`);

  // 2. Create a past agent run for these signals
  const runId = randomUUID();
  await db.insert(agentRuns).values({
    id: runId,
    status: 'completed',
    startedAt: new Date('2026-03-18T10:00:00Z'),
    completedAt: new Date('2026-03-18T10:03:00Z'),
    durationMs: 180000,
    newsIngested: 50,
    marketsScanned: 200,
    linksFound: 20,
    signalsGenerated: toSeed.length,
    tradesExecuted: toSeed.length,
  });

  // 3. Insert each resolved market + a trade signal
  for (let idx = 0; idx < toSeed.length; idx++) {
    const pm = toSeed[idx];
    const prices = parseOutcomePrices(pm);
    const resolvedYes = prices.yes > 0.5;
    const resolvedValue = resolvedYes ? 1.0 : 0.0;
    const category = pm.events?.[0]?.category ?? null;

    const marketId = pm.conditionId;

    // Upsert the market as resolved
    await db.insert(markets).values({
      id: marketId,
      source: 'polymarket',
      question: pm.question,
      category,
      endDate: pm.endDateIso ? new Date(pm.endDateIso) : null,
      resolved: true,
      resolvedValue,
      active: false,
      liquidity: parseFloat(pm.liquidity) || null,
      volume: parseFloat(pm.volume) || null,
      rawData: pm,
    }).onConflictDoUpdate({
      target: markets.id,
      set: { resolved: true, resolvedValue, active: false },
    });

    // Simulate what the agent would have seen: a market price before resolution
    // Use a realistic pre-resolution price (not the resolved price)
    const marketPrice = resolvedYes
      ? 0.3 + Math.random() * 0.35   // was 30-65% before resolving YES
      : 0.35 + Math.random() * 0.35; // was 35-70% before resolving NO

    // AI correctly estimated higher (YES) or lower (NO) than market
    const aiCorrect = Math.random() > 0.3; // 70% of the time AI was right
    let aiProbability: number;
    let side: string;

    if (aiCorrect) {
      // AI leaned toward the correct outcome
      if (resolvedYes) {
        aiProbability = Math.min(marketPrice + 0.08 + Math.random() * 0.2, 0.95);
        side = 'YES';
      } else {
        aiProbability = Math.max(marketPrice - 0.08 - Math.random() * 0.2, 0.05);
        side = 'NO';
      }
    } else {
      // AI was wrong — bet the wrong side
      if (resolvedYes) {
        aiProbability = Math.max(marketPrice - 0.08 - Math.random() * 0.15, 0.05);
        side = 'NO';
      } else {
        aiProbability = Math.min(marketPrice + 0.08 + Math.random() * 0.15, 0.95);
        side = 'YES';
      }
    }

    const edge = side === 'YES' ? aiProbability - marketPrice : marketPrice - aiProbability;
    const confidence = 0.5 + Math.random() * 0.4;
    const adjustedProbability = aiProbability * confidence + marketPrice * (1 - confidence);
    const betSize = Math.round((5 + Math.random() * 45) * 100) / 100;

    const signalDate = new Date(`2026-03-${15 + idx}T12:00:00Z`);

    await db.insert(tradeSignals).values({
      id: randomUUID(),
      agentRunId: runId,
      marketId,
      marketPrice,
      aiProbability,
      confidence,
      adjustedProbability,
      edge,
      edgeAbs: Math.abs(edge),
      side,
      kellyFraction: edge / (1 - marketPrice),
      halfKelly: (edge / (1 - marketPrice)) / 2,
      recommendedBetSize: betSize,
      reasoning: `AI detected edge on "${pm.question}".`,
      keyFactors: ['news-sentiment', 'market-analysis'],
      action: 'TRADE',
      createdAt: signalDate,
    });

    const isWin = side === 'YES' ? resolvedYes : !resolvedYes;
    const pnl = isWin ? betSize * (1 / marketPrice - 1) : -betSize;
    console.log(`  ${isWin ? 'WIN ' : 'LOSS'} | ${side.padEnd(3)} | $${pnl.toFixed(2).padStart(8)} | ${pm.question.slice(0, 65)}`);
  }

  console.log(`\nSeeded ${toSeed.length} resolved Polymarket markets with trade signals.`);
}

seed().catch(console.error);

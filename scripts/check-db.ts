import { db } from '../src/lib/db';
import { agentRuns, newsArticles, markets, newsMarketLinks, tradeSignals, trades, positions } from '../src/lib/schema';
import { desc, count, eq } from 'drizzle-orm';

async function check() {
  const [runs, newsCount, mktCount, linksCount, signalsCount, tradesCount, posCount] = await Promise.all([
    db.select().from(agentRuns).orderBy(desc(agentRuns.startedAt)).limit(3),
    db.select({ count: count() }).from(newsArticles),
    db.select({ count: count() }).from(markets),
    db.select({ count: count() }).from(newsMarketLinks),
    db.select({ count: count() }).from(tradeSignals),
    db.select({ count: count() }).from(trades),
    db.select({ count: count() }).from(positions),
  ]);

  console.log('=== AGENT RUNS (last 3) ===');
  for (const r of runs) console.log(JSON.stringify(r, null, 2));

  console.log('\n=== TABLE COUNTS ===');
  console.log('news_articles:    ', newsCount[0].count);
  console.log('markets:          ', mktCount[0].count);
  console.log('news_market_links:', linksCount[0].count);
  console.log('trade_signals:    ', signalsCount[0].count);
  console.log('trades:           ', tradesCount[0].count);
  console.log('positions:        ', posCount[0].count);

  // Processed vs unprocessed
  const [procTrue, procFalse] = await Promise.all([
    db.select({ count: count() }).from(newsArticles).where(eq(newsArticles.processed, true)),
    db.select({ count: count() }).from(newsArticles).where(eq(newsArticles.processed, false)),
  ]);
  console.log('\n=== NEWS PROCESSING STATUS ===');
  console.log('processed=true: ', procTrue[0].count);
  console.log('processed=false:', procFalse[0].count);

  // Sample a few markets
  const sampleMarkets = await db.select({
    id: markets.id,
    source: markets.source,
    question: markets.question,
    active: markets.active,
    updatedAt: markets.updatedAt,
  }).from(markets).orderBy(desc(markets.updatedAt)).limit(5);

  console.log('\n=== SAMPLE MARKETS (latest 5) ===');
  for (const m of sampleMarkets) console.log(JSON.stringify(m, null, 2));

  // Sample signals if any
  if (signalsCount[0].count > 0) {
    const sampleSignals = await db.select().from(tradeSignals).orderBy(desc(tradeSignals.createdAt)).limit(3);
    console.log('\n=== SAMPLE SIGNALS (latest 3) ===');
    for (const s of sampleSignals) console.log(JSON.stringify(s, null, 2));
  }
}

check().catch(console.error);

async function breakdown() {
  const { sql } = await import('drizzle-orm');
  const bySrc = await db.execute(sql`SELECT source, COUNT(*)::int as n FROM markets GROUP BY source ORDER BY n DESC`);
  const byCat = await db.execute(sql`SELECT COALESCE(category, '(null)') as category, COUNT(*)::int as n FROM markets GROUP BY category ORDER BY n DESC`);
  console.log('\n=== MARKETS BY SOURCE ===');
  for (const r of bySrc.rows) console.log(r);
  console.log('\n=== MARKETS BY CATEGORY ===');
  for (const r of byCat.rows) console.log(r);
}

breakdown().catch(console.error);

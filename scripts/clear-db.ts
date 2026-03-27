import { db } from '../src/lib/db';
import { agentRuns, newsArticles, markets, newsMarketLinks, tradeSignals, trades, positions } from '../src/lib/schema';
import { sql } from 'drizzle-orm';

async function clear() {
  // Delete in FK-safe order
  await db.delete(trades);
  await db.delete(positions);
  await db.delete(tradeSignals);
  await db.delete(newsMarketLinks);
  await db.delete(agentRuns);
  await db.delete(newsArticles);
  await db.delete(markets);
  console.log('DB cleared.');
}

clear().catch(console.error);

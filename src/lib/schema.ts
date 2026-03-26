// Schema tables added in issues #4-7
import { pgTable, text, real, boolean, timestamp, jsonb } from 'drizzle-orm/pg-core';

export const markets = pgTable('markets', {
  id: text('id').primaryKey(),
  source: text('source').notNull(),        // 'polymarket' | 'gemini'
  question: text('question').notNull(),
  category: text('category'),
  endDate: timestamp('end_date'),
  resolved: boolean('resolved').notNull().default(false),
  resolvedValue: real('resolved_value'),
  active: boolean('active').notNull().default(true),
  liquidity: real('liquidity'),
  volume: real('volume'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  rawData: jsonb('raw_data'),
});

export const marketSnapshots = pgTable('market_snapshots', {
  id: text('id').primaryKey(),
  marketId: text('market_id').notNull().references(() => markets.id),
  timestamp: timestamp('timestamp').notNull().defaultNow(),
  bestBid: real('best_bid'),
  bestAsk: real('best_ask'),
  midPrice: real('mid_price'),
  impliedProb: real('implied_prob'),
  spread: real('spread'),
  openInterest: real('open_interest'),
});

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

export const newsArticles = pgTable('news_articles', {
  id: text('id').primaryKey(),              // MD5 hash of URL for dedup
  title: text('title').notNull(),
  description: text('description'),
  content: text('content'),
  url: text('url').notNull().unique(),
  source: text('source').notNull(),         // 'newsapi' | 'rss-bbc' | 'rss-reuters' | 'rss-ap'
  publishedAt: timestamp('published_at').notNull(),
  fetchedAt: timestamp('fetched_at').notNull().defaultNow(),
  processed: boolean('processed').notNull().default(false),
  relevanceScore: real('relevance_score'),
});

export const newsMarketLinks = pgTable('news_market_links', {
  id: text('id').primaryKey(),
  newsId: text('news_id').notNull().references(() => newsArticles.id),
  marketId: text('market_id').notNull().references(() => markets.id),
  relevanceScore: real('relevance_score').notNull(),   // 0.0-1.0, from AI
  aiReasoning: text('ai_reasoning'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

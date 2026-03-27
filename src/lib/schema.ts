// Schema tables added in issues #4-7
import { pgTable, text, real, boolean, timestamp, jsonb, index, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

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

export const agentRuns = pgTable('agent_runs', {
  id: text('id').primaryKey(),
  status: text('status').notNull().default('running'),     // 'running' | 'completed' | 'failed'
  startedAt: timestamp('started_at').defaultNow(),
  completedAt: timestamp('completed_at'),
  durationMs: integer('duration_ms'),
  newsIngested: integer('news_ingested').default(0),
  marketsScanned: integer('markets_scanned').default(0),
  linksFound: integer('links_found').default(0),
  signalsGenerated: integer('signals_generated').default(0),
  tradesExecuted: integer('trades_executed').default(0),
  totalEdge: real('total_edge'),
  aiTokensUsed: integer('ai_tokens_used').default(0),
  aiCallsMade: integer('ai_calls_made').default(0),
  errors: jsonb('errors'),                                 // string[]
  runLog: jsonb('run_log'),                                // full structured log
}, (t) => [
  index('runs_started_idx').on(t.startedAt),
  index('runs_status_idx').on(t.status),
]);

export const tradeSignals = pgTable('trade_signals', {
  id: text('id').primaryKey(),
  agentRunId: text('agent_run_id').references(() => agentRuns.id),
  marketId: text('market_id').notNull().references(() => markets.id),
  triggerArticleId: text('trigger_article_id').references(() => newsArticles.id),
  marketPrice: real('market_price').notNull(),
  aiProbability: real('ai_probability').notNull(),
  confidence: real('confidence').notNull(),
  adjustedProbability: real('adjusted_probability').notNull(),
  edge: real('edge').notNull(),
  edgeAbs: real('edge_abs').notNull(),
  side: text('side').notNull(),                        // 'YES' | 'NO'
  kellyFraction: real('kelly_fraction').notNull(),
  halfKelly: real('half_kelly').notNull(),
  recommendedBetSize: real('recommended_bet_size').notNull(),
  reasoning: text('reasoning'),
  keyFactors: jsonb('key_factors'),                    // string[]
  newsImpact: text('news_impact'),
  baseRate: real('base_rate'),
  geminiCrossPrice: real('gemini_cross_price'),
  action: text('action').notNull(),                    // 'TRADE' | 'SKIP'
  skipReason: text('skip_reason'),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [
  index('signals_run_idx').on(t.agentRunId),
  index('signals_market_idx').on(t.marketId),
  index('signals_action_idx').on(t.action),
]);

export const trades = pgTable('trades', {
  id: text('id').primaryKey(),
  signalId: text('signal_id').notNull().references(() => tradeSignals.id),
  marketId: text('market_id').notNull().references(() => markets.id),
  mode: text('mode').notNull(),                        // 'paper' | 'live'
  side: text('side').notNull(),                        // 'YES' | 'NO'
  entryPrice: real('entry_price').notNull(),
  sizeUsd: real('size_usd').notNull(),
  shares: real('shares').notNull(),
  polymarketOrderId: text('polymarket_order_id'),
  status: text('status').notNull().default('open'),    // 'open' | 'filled' | 'settled' | 'cancelled'
  exitPrice: real('exit_price'),
  realizedPnl: real('realized_pnl'),
  settledOutcome: text('settled_outcome'),             // 'YES' | 'NO'
  settledAt: timestamp('settled_at'),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => [
  index('trades_market_idx').on(t.marketId),
  index('trades_status_idx').on(t.status),
  index('trades_mode_idx').on(t.mode),
]);

export const positions = pgTable('positions', {
  id: text('id').primaryKey(),
  marketId: text('market_id').notNull().references(() => markets.id).unique(),
  side: text('side').notNull(),                        // 'YES' | 'NO'
  totalShares: real('total_shares').notNull(),
  avgEntryPrice: real('avg_entry_price').notNull(),
  totalCost: real('total_cost').notNull(),
  currentPrice: real('current_price'),
  unrealizedPnl: real('unrealized_pnl'),
  status: text('status').notNull().default('open'),    // 'open' | 'settled'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const positionsRelations = relations(positions, ({ one }) => ({
  market: one(markets, { fields: [positions.marketId], references: [markets.id] }),
}));

export const tradeSignalsRelations = relations(tradeSignals, ({ one }) => ({
  market: one(markets, { fields: [tradeSignals.marketId], references: [markets.id] }),
}));

export const agentConfig = pgTable('agent_config', {
  id: text('id').primaryKey().default('default'),          // singleton row
  mode: text('mode').notNull().default('paper'),           // 'paper' | 'live'
  bankroll: real('bankroll').notNull().default(1000),
  initialBankroll: real('initial_bankroll').notNull().default(1000),
  maxBetSize: real('max_bet_size').notNull().default(50),
  minBetSize: real('min_bet_size').notNull().default(5),
  minEdge: real('min_edge').notNull().default(0.05),
  minConfidence: real('min_confidence').notNull().default(0.4),
  kellyMultiplier: real('kelly_multiplier').notNull().default(0.5),
  maxPositions: integer('max_positions').notNull().default(10),
  maxExposurePct: real('max_exposure_pct').notNull().default(0.3),
  categoriesFilter: jsonb('categories_filter'),            // string[] | null (null = all)
  newsKeywords: jsonb('news_keywords'),                    // extra keywords for NewsAPI
  polymarketPrivateKey: text('polymarket_private_key'),    // encrypted, live mode only
  polymarketProfileAddress: text('polymarket_profile_address'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

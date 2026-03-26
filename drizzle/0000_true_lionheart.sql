CREATE TABLE "agent_config" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"mode" text DEFAULT 'paper' NOT NULL,
	"bankroll" real DEFAULT 1000 NOT NULL,
	"initial_bankroll" real DEFAULT 1000 NOT NULL,
	"max_bet_size" real DEFAULT 50 NOT NULL,
	"min_bet_size" real DEFAULT 5 NOT NULL,
	"min_edge" real DEFAULT 0.05 NOT NULL,
	"min_confidence" real DEFAULT 0.4 NOT NULL,
	"kelly_multiplier" real DEFAULT 0.5 NOT NULL,
	"max_positions" integer DEFAULT 10 NOT NULL,
	"max_exposure_pct" real DEFAULT 0.3 NOT NULL,
	"categories_filter" jsonb,
	"news_keywords" jsonb,
	"polymarket_private_key" text,
	"polymarket_profile_address" text,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "agent_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"started_at" timestamp DEFAULT now(),
	"completed_at" timestamp,
	"duration_ms" integer,
	"news_ingested" integer DEFAULT 0,
	"markets_scanned" integer DEFAULT 0,
	"links_found" integer DEFAULT 0,
	"signals_generated" integer DEFAULT 0,
	"trades_executed" integer DEFAULT 0,
	"total_edge" real,
	"ai_tokens_used" integer DEFAULT 0,
	"ai_calls_made" integer DEFAULT 0,
	"errors" jsonb,
	"run_log" jsonb
);
--> statement-breakpoint
CREATE TABLE "market_snapshots" (
	"id" text PRIMARY KEY NOT NULL,
	"market_id" text NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	"best_bid" real,
	"best_ask" real,
	"mid_price" real,
	"implied_prob" real,
	"spread" real,
	"open_interest" real
);
--> statement-breakpoint
CREATE TABLE "markets" (
	"id" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"question" text NOT NULL,
	"category" text,
	"end_date" timestamp,
	"resolved" boolean DEFAULT false NOT NULL,
	"resolved_value" real,
	"active" boolean DEFAULT true NOT NULL,
	"liquidity" real,
	"volume" real,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"raw_data" jsonb
);
--> statement-breakpoint
CREATE TABLE "news_articles" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"content" text,
	"url" text NOT NULL,
	"source" text NOT NULL,
	"published_at" timestamp NOT NULL,
	"fetched_at" timestamp DEFAULT now() NOT NULL,
	"processed" boolean DEFAULT false NOT NULL,
	"relevance_score" real,
	CONSTRAINT "news_articles_url_unique" UNIQUE("url")
);
--> statement-breakpoint
CREATE TABLE "news_market_links" (
	"id" text PRIMARY KEY NOT NULL,
	"news_id" text NOT NULL,
	"market_id" text NOT NULL,
	"relevance_score" real NOT NULL,
	"ai_reasoning" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "positions" (
	"id" text PRIMARY KEY NOT NULL,
	"market_id" text NOT NULL,
	"side" text NOT NULL,
	"total_shares" real NOT NULL,
	"avg_entry_price" real NOT NULL,
	"total_cost" real NOT NULL,
	"current_price" real,
	"unrealized_pnl" real,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "positions_market_id_unique" UNIQUE("market_id")
);
--> statement-breakpoint
CREATE TABLE "trade_signals" (
	"id" text PRIMARY KEY NOT NULL,
	"agent_run_id" text,
	"market_id" text NOT NULL,
	"trigger_article_id" text,
	"market_price" real NOT NULL,
	"ai_probability" real NOT NULL,
	"confidence" real NOT NULL,
	"adjusted_probability" real NOT NULL,
	"edge" real NOT NULL,
	"edge_abs" real NOT NULL,
	"side" text NOT NULL,
	"kelly_fraction" real NOT NULL,
	"half_kelly" real NOT NULL,
	"recommended_bet_size" real NOT NULL,
	"reasoning" text,
	"key_factors" jsonb,
	"news_impact" text,
	"base_rate" real,
	"gemini_cross_price" real,
	"action" text NOT NULL,
	"skip_reason" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "trades" (
	"id" text PRIMARY KEY NOT NULL,
	"signal_id" text NOT NULL,
	"market_id" text NOT NULL,
	"mode" text NOT NULL,
	"side" text NOT NULL,
	"entry_price" real NOT NULL,
	"size_usd" real NOT NULL,
	"shares" real NOT NULL,
	"polymarket_order_id" text,
	"status" text DEFAULT 'open' NOT NULL,
	"exit_price" real,
	"realized_pnl" real,
	"settled_outcome" text,
	"settled_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "market_snapshots" ADD CONSTRAINT "market_snapshots_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_market_links" ADD CONSTRAINT "news_market_links_news_id_news_articles_id_fk" FOREIGN KEY ("news_id") REFERENCES "public"."news_articles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_market_links" ADD CONSTRAINT "news_market_links_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "positions" ADD CONSTRAINT "positions_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_signals" ADD CONSTRAINT "trade_signals_agent_run_id_agent_runs_id_fk" FOREIGN KEY ("agent_run_id") REFERENCES "public"."agent_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_signals" ADD CONSTRAINT "trade_signals_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_signals" ADD CONSTRAINT "trade_signals_trigger_article_id_news_articles_id_fk" FOREIGN KEY ("trigger_article_id") REFERENCES "public"."news_articles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_signal_id_trade_signals_id_fk" FOREIGN KEY ("signal_id") REFERENCES "public"."trade_signals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "runs_started_idx" ON "agent_runs" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "runs_status_idx" ON "agent_runs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "signals_run_idx" ON "trade_signals" USING btree ("agent_run_id");--> statement-breakpoint
CREATE INDEX "signals_market_idx" ON "trade_signals" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "signals_action_idx" ON "trade_signals" USING btree ("action");--> statement-breakpoint
CREATE INDEX "trades_market_idx" ON "trades" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "trades_status_idx" ON "trades" USING btree ("status");--> statement-breakpoint
CREATE INDEX "trades_mode_idx" ON "trades" USING btree ("mode");
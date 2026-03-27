import { db } from '@/lib/db';
import { trades, positions, agentConfig } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

export interface TradeParams {
  marketId: string;
  signalId: string;
  direction: 'YES' | 'NO';
  size: number;        // USDC amount
  price: number;       // Entry price (0.0 - 1.0)
}

export interface TradeResult {
  tradeId: string;
  mode: 'paper' | 'live';
  success: boolean;
  polymarketOrderId?: string;
  error?: string;
}

// Execute a paper trade (always safe — just writes to DB)
export async function executePaperTrade(params: TradeParams): Promise<TradeResult> {
  const tradeId = randomUUID();
  const shares = params.price > 0 ? params.size / params.price : 0;

  await db.insert(trades).values({
    id: tradeId,
    signalId: params.signalId,
    marketId: params.marketId,
    mode: 'paper',
    side: params.direction,
    sizeUsd: params.size,
    entryPrice: params.price,
    shares,
    status: 'open',
  });

  await upsertPosition(params, shares);

  return { tradeId, mode: 'paper', success: true };
}

async function upsertPosition(params: TradeParams, shares: number): Promise<void> {
  const existing = await db.query.positions.findFirst({
    where: eq(positions.marketId, params.marketId),
  });

  if (existing) {
    // Average into existing position
    const newShares = existing.totalShares + shares;
    const newAvgPrice =
      newShares > 0
        ? (existing.totalShares * existing.avgEntryPrice + shares * params.price) / newShares
        : params.price;
    const newTotalCost = existing.totalCost + params.size;

    await db
      .update(positions)
      .set({ totalShares: newShares, avgEntryPrice: newAvgPrice, totalCost: newTotalCost, updatedAt: new Date() })
      .where(eq(positions.marketId, params.marketId));
  } else {
    await db.insert(positions).values({
      id: randomUUID(),
      marketId: params.marketId,
      side: params.direction,
      totalShares: shares,
      avgEntryPrice: params.price,
      totalCost: params.size,
    });
  }
}

// Route to paper or live based on config
export async function executeTrade(params: TradeParams): Promise<TradeResult> {
  const config = await db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') });
  const mode = config?.mode ?? 'paper';

  if (mode === 'paper') {
    return executePaperTrade(params);
  } else {
    // Live mode implemented in #26
    throw new Error('Live trading not yet implemented — see issue #26');
  }
}

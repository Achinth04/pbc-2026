import { ClobClient, Side, OrderType, Chain } from '@polymarket/clob-client';
import { ethers } from 'ethers';
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { trades, positions, agentConfig, markets } from '@/lib/schema';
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

// Execute a live trade via Polymarket CLOB client (uses real USDC on Polygon)
export async function executeLiveTrade(params: TradeParams): Promise<TradeResult> {
  const privateKey = env.POLYMARKET_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error('POLYMARKET_PRIVATE_KEY env var is not set');
  }

  // ethers v6 Wallet — adapt to ClobSigner interface (which expects ethers v5 _signTypedData)
  const wallet = new ethers.Wallet(privateKey);
  const signer = {
    _signTypedData: (domain: Record<string, unknown>, types: Record<string, unknown>, value: Record<string, unknown>) =>
      wallet.signTypedData(domain as Parameters<typeof wallet.signTypedData>[0], types as Parameters<typeof wallet.signTypedData>[1], value),
    getAddress: () => wallet.getAddress(),
  };

  // Derive L2 API credentials from the wallet (creates or reuses existing key)
  const initClient = new ClobClient('https://clob.polymarket.com', Chain.POLYGON, signer as never);
  const creds = await initClient.createOrDeriveApiKey();

  const clobClient = new ClobClient('https://clob.polymarket.com', Chain.POLYGON, signer as never, creds);

  // Resolve CLOB tokenID from stored rawData
  const market = await db.query.markets.findFirst({ where: eq(markets.id, params.marketId) });
  const rawData = market?.rawData as { clobTokenIds?: string } | null;
  const tokenIds: string[] = rawData?.clobTokenIds ? JSON.parse(rawData.clobTokenIds) : [];
  const tokenID = params.direction === 'YES' ? tokenIds[0] : tokenIds[1];
  if (!tokenID) {
    throw new Error(`No CLOB token ID for market ${params.marketId} direction ${params.direction}`);
  }

  // Build and submit market order (FOK — fill or kill, standard for market orders)
  let orderResponse: { orderID: string; success: boolean; errorMsg?: string };
  try {
    const signedOrder = await clobClient.createMarketOrder({
      tokenID,
      side: Side.BUY,
      amount: params.size,
    });
    orderResponse = await clobClient.postOrder(signedOrder, OrderType.FOK);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { tradeId: randomUUID(), mode: 'live', success: false, error: `CLOB order failed: ${msg}` };
  }

  if (!orderResponse.success) {
    return { tradeId: randomUUID(), mode: 'live', success: false, error: `CLOB rejected order: ${orderResponse.errorMsg}` };
  }

  const tradeId = randomUUID();
  const shares = params.price > 0 ? params.size / params.price : 0;

  await db.insert(trades).values({
    id: tradeId,
    signalId: params.signalId,
    marketId: params.marketId,
    mode: 'live',
    side: params.direction,
    sizeUsd: params.size,
    entryPrice: params.price,
    shares,
    polymarketOrderId: orderResponse.orderID,
    status: 'open',
  });

  await upsertPosition(params, shares);

  return { tradeId, mode: 'live', success: true, polymarketOrderId: orderResponse.orderID };
}

// Route to paper or live based on config
export async function executeTrade(params: TradeParams): Promise<TradeResult> {
  const config = await db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') });
  const mode = config?.mode ?? 'paper';

  const pk = env.POLYMARKET_PRIVATE_KEY;
  const hasValidKey = pk && pk.length === 66 && pk.startsWith('0x') && !pk.includes('<');

  if (mode === 'paper' || !hasValidKey) {
    if (mode === 'live' && !hasValidKey) {
      console.warn('Live mode requested but no valid POLYMARKET_PRIVATE_KEY — falling back to paper');
    }
    return executePaperTrade(params);
  } else {
    return executeLiveTrade(params);
  }
}

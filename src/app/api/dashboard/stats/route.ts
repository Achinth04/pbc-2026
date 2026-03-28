import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { trades, positions, agentRuns, agentConfig } from '@/lib/schema';
import { eq, sum, count, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [tradeCount, positionData, runData, pnlData, config] = await Promise.all([
    db.select({ count: count() }).from(trades),
    db.select({ totalExposure: sql<string>`coalesce(sum(${positions.totalCost}), 0)`, openCount: count() }).from(positions),
    db.select({ count: count() }).from(agentRuns).where(eq(agentRuns.status, 'completed')),
    db.select({ totalPnl: sql<string>`coalesce(sum(${trades.realizedPnl}), 0)` }).from(trades),
    db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') }),
  ]);

  return NextResponse.json(
    {
      totalTrades: tradeCount[0]?.count ?? 0,
      exposure: Number(positionData[0]?.totalExposure ?? 0),
      openPositions: positionData[0]?.openCount ?? 0,
      agentRunCount: runData[0]?.count ?? 0,
      totalPnl: Number(pnlData[0]?.totalPnl ?? 0),
      mode: config?.mode ?? 'paper',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

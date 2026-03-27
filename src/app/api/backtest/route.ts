import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { tradeSignals } from '@/lib/schema';
import { and, eq, gte, lte, desc } from 'drizzle-orm';
import { generateBacktestNarrative } from '@/lib/ai/gemini-flash';

export async function POST(request: Request) {
  const body = await request.json();
  const { startDate, endDate, initialBankroll = 1000 } = body;

  // Fetch all TRADE signals in date range
  const signals = await db.query.tradeSignals.findMany({
    where: and(
      eq(tradeSignals.action, 'TRADE'),
      startDate ? gte(tradeSignals.createdAt, new Date(startDate)) : undefined,
      endDate ? lte(tradeSignals.createdAt, new Date(endDate)) : undefined,
    ),
    orderBy: [desc(tradeSignals.createdAt)],
    limit: 100,
    with: { market: true },
  });

  // Simulate paper trading performance
  let bankroll = initialBankroll;
  let totalPnl = 0;
  let wins = 0;
  let losses = 0;

  const backtestTrades = await Promise.all(
    signals.map(async (signal) => {
      const market = signal.market;
      const resolved = market?.resolved ?? false;
      const resolvedValue = market?.resolvedValue ?? null;
      let pnl = 0;

      if (resolved && resolvedValue !== null) {
        const isWin = signal.side === 'YES' ? resolvedValue > 0.5 : resolvedValue < 0.5;
        pnl = isWin
          ? signal.recommendedBetSize * (1 / signal.marketPrice - 1)
          : -signal.recommendedBetSize;
        bankroll += pnl;
        totalPnl += pnl;
        if (isWin) wins++; else losses++;
      }

      // Generate AI narrative for this trade (optional — failure is non-fatal)
      let narrative = '';
      try {
        narrative = await generateBacktestNarrative({
          marketQuestion: market?.question ?? signal.marketId,
          newsHeadline: signal.triggerArticleId ?? 'No specific news trigger',
          aiProbability: signal.aiProbability,
          marketProbability: signal.marketPrice,
          edge: signal.edge,
          betSize: signal.recommendedBetSize,
          outcome: resolved ? (pnl > 0 ? 'WIN' : 'LOSS') : 'PENDING',
        });
      } catch { /* AI narrative is optional */ }

      return { signal, market, pnl, resolved, narrative };
    })
  );

  return NextResponse.json({
    summary: {
      totalSignals: signals.length,
      totalPnl: totalPnl.toFixed(2),
      winRate: wins + losses > 0 ? ((wins / (wins + losses)) * 100).toFixed(1) : '0',
      finalBankroll: bankroll.toFixed(2),
    },
    trades: backtestTrades,
  });
}

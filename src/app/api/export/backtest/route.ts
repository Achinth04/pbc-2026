export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { tradeSignals, agentRuns } from '@/lib/schema';
import { desc } from 'drizzle-orm';

export async function GET() {
  const [signals, runs] = await Promise.all([
    db.query.tradeSignals.findMany({
      orderBy: [desc(tradeSignals.createdAt)],
      limit: 100,
      with: { market: true },
    }),
    db.query.agentRuns.findMany({
      orderBy: [desc(agentRuns.startedAt)],
      limit: 10,
    }),
  ]);

  const tradeSignalsList = signals.filter(s => s.action === 'TRADE');

  const exportData = {
    exportedAt: new Date().toISOString(),
    agentVersion: '1.0.0',
    agentRuns: runs.map(r => ({
      id: r.id,
      startedAt: r.startedAt,
      completedAt: r.completedAt,
      status: r.status,
      newsIngested: r.newsIngested,
      marketsScanned: r.marketsScanned,
      signalsGenerated: r.signalsGenerated,
      tradesExecuted: r.tradesExecuted,
      durationMs: r.durationMs,
    })),
    signals: signals.map(s => ({
      id: s.id,
      createdAt: s.createdAt,
      marketQuestion: s.market?.question ?? s.marketId,
      marketSource: s.market?.source,
      triggerArticleId: s.triggerArticleId,
      aiProbability: s.aiProbability,
      marketProbability: s.marketPrice,
      confidence: s.confidence,
      adjustedProbability: s.adjustedProbability,
      edge: s.edge,
      kellyFraction: s.kellyFraction,
      recommendedBet: s.recommendedBetSize,
      side: s.side,
      action: s.action,
      skipReason: s.skipReason,
    })),
    summary: {
      totalSignals: signals.length,
      tradeSignals: tradeSignalsList.length,
      skippedSignals: signals.filter(s => s.action === 'SKIP').length,
      avgEdge:
        tradeSignalsList.length > 0
          ? tradeSignalsList.reduce((sum, s) => sum + s.edge, 0) / tradeSignalsList.length
          : 0,
    },
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="edgerunner-backtest-${Date.now()}.json"`,
    },
  });
}

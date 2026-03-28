'use client';
import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { LWAreaChart } from '@/components/charts/area-chart';
import { EmptyState } from '@/components/ui/empty-state';
import { TrendingUp } from 'lucide-react';

export function EquityCurve() {
  const [trades, setTrades] = useState<Array<{ createdAt: string; sizeUsd: number; realizedPnl: number | null; unrealizedPnl: number | null }>>([]);
  const [loading, setLoading] = useState(true);

  const fetchTrades = useCallback(() => {
    fetch('/api/trades?limit=200')
      .then(r => r.json())
      .then(data => { setTrades(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  useEffect(() => { fetchTrades(); }, [fetchTrades]);

  useEffect(() => {
    window.addEventListener('agent-run-complete', fetchTrades);
    return () => window.removeEventListener('agent-run-complete', fetchTrades);
  }, [fetchTrades]);

  // API returns newest-first — reverse so cumulative sum runs oldest→newest
  const chronological = [...trades].reverse();

  // Build intraday equity curve using Unix timestamps (seconds) for resolution
  const startTs = chronological.length > 0
    ? Math.floor(new Date(chronological[0].createdAt).getTime() / 1000) - 3600
    : Math.floor(Date.now() / 1000);

  const rawData = chronological.reduce<Array<{ time: number; value: number }>>(
    (acc, t) => {
      const prev = acc[acc.length - 1]?.value ?? 1000;
      const ts = Math.floor(new Date(t.createdAt).getTime() / 1000);
      // Settled: add realized P&L. Open: zero impact (capital at work).
      const impact = t.realizedPnl !== null ? t.realizedPnl : 0;
      acc.push({ time: ts, value: Math.max(0, prev + impact) });
      return acc;
    },
    [{ time: startTs, value: 1000 }],
  );

  const chartData = rawData;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
          Paper Bankroll (P&L)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[200px] w-full" />
        ) : chartData.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="No trade history yet"
            description="Run the agent to generate trades and see the equity curve."
            className="h-[200px]"
          />
        ) : (
          <LWAreaChart data={chartData} height={200} color="#3B82F6" />
        )}
      </CardContent>
    </Card>
  );
}

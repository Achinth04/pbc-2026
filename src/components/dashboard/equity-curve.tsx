'use client';
import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { LWAreaChart } from '@/components/charts/area-chart';
import { EmptyState } from '@/components/ui/empty-state';
import { TrendingUp } from 'lucide-react';

export function EquityCurve() {
  const [trades, setTrades] = useState<Array<{ createdAt: string; sizeUsd: number; realizedPnl: number | null }>>([]);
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

  const rawData = chronological.reduce<Array<{ time: string; value: number }>>((acc, t) => {
    const prev = acc[acc.length - 1]?.value ?? 1000;
    const date = new Date(t.createdAt).toISOString().slice(0, 10);
    // Settled trades: use realizedPnl (net profit/loss)
    // Open trades: show capital deployed as negative (money at work)
    const impact = t.realizedPnl !== null ? t.realizedPnl : -t.sizeUsd;
    acc.push({ time: date, value: Math.max(0, prev + impact) });
    return acc;
  }, []);

  // Keep only last point per day
  const seen = new Set<string>();
  const chartData = [...rawData].reverse()
    .filter(d => { if (seen.has(d.time)) return false; seen.add(d.time); return true; })
    .reverse();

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

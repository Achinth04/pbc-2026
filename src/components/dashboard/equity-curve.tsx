'use client';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { LWAreaChart } from '@/components/charts/area-chart';

export function EquityCurve() {
  const [trades, setTrades] = useState<Array<{ createdAt: string; realizedPnl: number | null }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/trades?limit=100')
      .then(r => r.json())
      .then(setTrades)
      .finally(() => setLoading(false));
  }, []);

  // Build cumulative bankroll series — deduplicate dates by taking the last value per date
  const rawData = trades
    .filter(t => t.realizedPnl !== null)
    .reduce<Array<{ time: string; value: number }>>((acc, t) => {
      const prev = acc[acc.length - 1]?.value ?? 1000;
      const date = new Date(t.createdAt).toISOString().slice(0, 10);
      acc.push({ time: date, value: prev + (t.realizedPnl ?? 0) });
      return acc;
    }, []);

  // lightweight-charts requires strictly ascending, unique time values
  const seen = new Set<string>();
  const chartData = rawData
    .slice()
    .reverse()
    .filter(d => {
      if (seen.has(d.time)) return false;
      seen.add(d.time);
      return true;
    })
    .reverse();

  if (loading) {
    return (
      <Card className="bg-card border-border col-span-2">
        <CardHeader><CardTitle className="text-sm">Paper Bankroll (P&L)</CardTitle></CardHeader>
        <CardContent>
          <Skeleton className="h-[200px] w-full" />
        </CardContent>
      </Card>
    );
  }

  if (chartData.length === 0) return null;

  return (
    <Card className="bg-card border-border col-span-2">
      <CardHeader><CardTitle className="text-sm">Paper Bankroll (P&L)</CardTitle></CardHeader>
      <CardContent>
        <LWAreaChart data={chartData} height={200} color="#3B82F6" />
      </CardContent>
    </Card>
  );
}

'use client';
import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function EquityCurve() {
  const [trades, setTrades] = useState<Array<{ createdAt: string; realizedPnl: number | null }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/trades?limit=100')
      .then(r => r.json())
      .then(setTrades)
      .finally(() => setLoading(false));
  }, []);

  const chartData = trades
    .filter(t => t.realizedPnl !== null)
    .reduce<Array<{ label: string; bankroll: number }>>((acc, t, i) => {
      const prev = acc[i - 1]?.bankroll ?? 1000;
      acc.push({ label: new Date(t.createdAt).toLocaleDateString(), bankroll: prev + (t.realizedPnl ?? 0) });
      return acc;
    }, []);

  if (loading) {
    return (
      <Card className="bg-gray-900 border-gray-800 col-span-2">
        <CardHeader><CardTitle className="text-sm">Paper Bankroll (P&L)</CardTitle></CardHeader>
        <CardContent>
          <Skeleton className="h-[180px] w-full bg-gray-800" />
        </CardContent>
      </Card>
    );
  }

  if (chartData.length === 0) return null;

  return (
    <Card className="bg-gray-900 border-gray-800 col-span-2">
      <CardHeader><CardTitle className="text-sm">Paper Bankroll (P&L)</CardTitle></CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={chartData}>
            <XAxis dataKey="label" stroke="#6b7280" tick={{ fontSize: 10 }} />
            <YAxis stroke="#6b7280" tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151', fontSize: 12 }} />
            <Line type="monotone" dataKey="bankroll" stroke="#3b82f6" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

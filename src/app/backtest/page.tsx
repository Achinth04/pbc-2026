'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface BacktestResult {
  summary: { totalSignals: number; totalPnl: string; winRate: string; finalBankroll: string };
  trades: Array<{
    signal: { side: string; recommendedBetSize: number; edge: number; marketPrice: number; aiProbability: number };
    market: { question: string } | null;
    pnl: number;
    resolved: boolean;
    narrative: string;
  }>;
}

export default function BacktestPage() {
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runBacktest = async () => {
    setLoading(true);
    const res = await fetch('/api/backtest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const data = await res.json();
    setResult(data);
    setLoading(false);
  };

  // Build cumulative PnL chart data
  const chartData = result?.trades
    .filter(t => t.resolved)
    .reduce<Array<{ i: number; bankroll: number }>>((acc, t, i) => {
      const prev = acc[i - 1]?.bankroll ?? 1000;
      acc.push({ i: i + 1, bankroll: prev + t.pnl });
      return acc;
    }, []) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Backtest</h2>
        <Button onClick={runBacktest} disabled={loading} className="bg-blue-600 hover:bg-blue-700">
          {loading ? 'Running...' : 'Run Backtest'}
        </Button>
      </div>

      {result && (
        <>
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Total Signals', value: result.summary.totalSignals },
              { label: 'Total PnL', value: `$${result.summary.totalPnl}` },
              { label: 'Win Rate', value: `${result.summary.winRate}%` },
              { label: 'Final Bankroll', value: `$${result.summary.finalBankroll}` },
            ].map(s => (
              <Card key={s.label} className="bg-gray-900 border-gray-800">
                <CardHeader className="pb-1"><CardTitle className="text-xs text-gray-400">{s.label}</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold">{s.value}</p></CardContent>
              </Card>
            ))}
          </div>

          {chartData.length > 0 && (
            <Card className="bg-gray-900 border-gray-800">
              <CardHeader><CardTitle className="text-sm">Bankroll Over Time</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={chartData}>
                    <XAxis dataKey="i" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip contentStyle={{ background: '#111827', border: '1px solid #374151' }} />
                    <Line type="monotone" dataKey="bankroll" stroke="#3b82f6" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {result.trades.map((t, i) => (
              <Card key={i} className="bg-gray-900 border-gray-800">
                <CardContent className="pt-4">
                  <p className="text-sm font-medium">{t.market?.question ?? 'Unknown market'}</p>
                  <div className="flex gap-3 mt-2 text-xs text-gray-400">
                    <span>AI: {(t.signal.aiProbability * 100).toFixed(0)}%</span>
                    <span>Market: {(t.signal.marketPrice * 100).toFixed(0)}%</span>
                    <span>Edge: {(t.signal.edge * 100).toFixed(1)}%</span>
                    <span>Bet: ${t.signal.recommendedBetSize.toFixed(2)}</span>
                    {t.resolved && <span className={t.pnl >= 0 ? 'text-green-400' : 'text-red-400'}>PnL: ${t.pnl.toFixed(2)}</span>}
                    {!t.resolved && <Badge variant="secondary">Pending</Badge>}
                  </div>
                  {t.narrative && <p className="text-xs text-gray-400 mt-2 italic">{t.narrative}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {!result && !loading && <p className="text-gray-500">Click &quot;Run Backtest&quot; to analyze historical signal performance.</p>}
    </div>
  );
}

'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LWAreaChart } from '@/components/charts/area-chart';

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
    toast.loading('Running backtest...', { id: 'backtest' });
    const res = await fetch('/api/backtest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const data = await res.json();
    setResult(data);
    toast.success(`Backtest complete — ${data.summary.totalSignals} signals`, { id: 'backtest' });
    setLoading(false);
  };

  // Build cumulative PnL chart data for lightweight-charts (needs unique ascending date strings)
  const rawChartData = result?.trades
    .filter(t => t.resolved)
    .reduce<Array<{ time: string; value: number }>>((acc, t) => {
      const prev = acc[acc.length - 1]?.value ?? 1000;
      // Use index-based time to guarantee uniqueness since backtests can have multiple trades per day
      acc.push({ time: `2020-01-${String(acc.length + 1).padStart(2, '0')}`, value: prev + t.pnl });
      return acc;
    }, []) ?? [];
  const chartData = rawChartData;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Backtest</h2>
        <div className="flex items-center gap-3">
          <a href="/api/export/backtest" download className="text-sm text-primary hover:underline">
            Download Backtest Log (JSON)
          </a>
          <Button onClick={runBacktest} disabled={loading} className="bg-primary hover:bg-primary/90">
            {loading ? 'Running...' : 'Run Backtest'}
          </Button>
        </div>
      </div>

      {result && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Signals', value: result.summary.totalSignals },
              { label: 'Total PnL', value: `$${result.summary.totalPnl}` },
              { label: 'Win Rate', value: `${result.summary.winRate}%` },
              { label: 'Final Bankroll', value: `$${result.summary.finalBankroll}` },
            ].map(s => (
              <Card key={s.label} className="bg-card border-border">
                <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">{s.label}</CardTitle></CardHeader>
                <CardContent><p className="text-xl font-bold tabular-nums">{s.value}</p></CardContent>
              </Card>
            ))}
          </div>

          {chartData.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-sm">Bankroll Over Time</CardTitle></CardHeader>
              <CardContent>
                <LWAreaChart data={chartData} height={200} color="#8B5CF6" />
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {result.trades.map((t, i) => (
              <Card key={i} className="bg-card border-border">
                <CardContent className="pt-4">
                  <p className="text-sm font-medium">{t.market?.question ?? 'Unknown market'}</p>
                  <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                    <span className="tabular-nums">AI: {(t.signal.aiProbability * 100).toFixed(0)}%</span>
                    <span className="tabular-nums">Market: {(t.signal.marketPrice * 100).toFixed(0)}%</span>
                    <span className="tabular-nums">Edge: {(t.signal.edge * 100).toFixed(1)}%</span>
                    <span className="tabular-nums">Bet: ${t.signal.recommendedBetSize.toFixed(2)}</span>
                    {t.resolved && <span className={`tabular-nums ${t.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>PnL: ${t.pnl.toFixed(2)}</span>}
                    {!t.resolved && <Badge variant="secondary">Pending</Badge>}
                  </div>
                  {t.narrative && <p className="text-xs text-muted-foreground mt-2 italic">{t.narrative}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {!result && !loading && <p className="text-muted-foreground">Click &quot;Run Backtest&quot; to analyze historical signal performance.</p>}
    </div>
  );
}

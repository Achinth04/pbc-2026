'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatItem } from '@/components/ui/stat-item';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { LWAreaChart } from '@/components/charts/area-chart';
import { FlaskConical, Download } from 'lucide-react';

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

  const rawChartData = result?.trades
    .filter(t => t.resolved)
    .reduce<Array<{ time: string; value: number }>>((acc, t) => {
      const prev = acc[acc.length - 1]?.value ?? 1000;
      acc.push({ time: `2020-01-${String(acc.length + 1).padStart(2, '0')}`, value: prev + t.pnl });
      return acc;
    }, []) ?? [];

  const pnlNum = parseFloat(result?.summary.totalPnl ?? '0');
  const pnlPositive = pnlNum >= 0;

  const downloadResult = () => {
    if (!result) return;
    const json = JSON.stringify({ exportedAt: new Date().toISOString(), ...result }, null, 2);
    const blob = new Blob([json], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'edgerunner-backtest.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 250);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Backtest"
        description="Analyze historical signal performance against resolved markets"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={downloadResult}
              disabled={!result}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Download className="size-3.5" />
              Export JSON
            </button>
            <Button onClick={runBacktest} disabled={loading} size="sm" className="gap-1.5">
              {loading ? <>Running<span className="animate-pulse">…</span></> : <><FlaskConical className="size-3.5" />Run Backtest</>}
            </Button>
          </div>
        }
      />

      {!result && !loading && (
        <EmptyState
          icon={FlaskConical}
          title="No backtest results"
          description='Click "Run Backtest" to analyze historical signal performance.'
        />
      )}

      {result && (
        <div className="space-y-4">
          {/* Stat bar */}
          <div className="flex flex-wrap items-center gap-6 px-4 py-3 bg-card border border-border rounded-lg">
            <StatItem label="Total Signals" value={result.summary.totalSignals} />
            <div className="h-4 w-px bg-border hidden sm:block" />
            <StatItem
              label="Total P&L"
              value={`${pnlPositive ? '+' : ''}$${result.summary.totalPnl}`}
              valueClass={pnlPositive ? 'text-profit' : 'text-loss'}
            />
            <div className="h-4 w-px bg-border hidden sm:block" />
            <StatItem label="Win Rate" value={`${result.summary.winRate}%`} />
            <div className="h-4 w-px bg-border hidden sm:block" />
            <StatItem label="Final Bankroll" value={`$${result.summary.finalBankroll}`} valueClass="text-primary" />
          </div>

          {/* Equity curve */}
          {rawChartData.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                  Bankroll Over Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <LWAreaChart data={rawChartData} height={200} color="#8B5CF6" />
              </CardContent>
            </Card>
          )}

          {/* Trade list */}
          <div className="border border-border rounded-lg divide-y divide-border overflow-hidden">
            {result.trades.map((t, i) => (
              <div key={i} className="px-4 py-3 hover:bg-muted/20 transition-colors">
                {/* Header: question + P&L */}
                <div className="flex items-start justify-between gap-4">
                  <p className="text-xs font-medium text-foreground leading-snug flex-1">
                    {t.market?.question ?? 'Unknown market'}
                  </p>
                  <div className="shrink-0">
                    {t.resolved ? (
                      <span className={`text-xs font-mono tabular-nums font-semibold ${t.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                        {t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(2)}
                      </span>
                    ) : (
                      <Badge variant="secondary" className="text-[9px]">Pending</Badge>
                    )}
                  </div>
                </div>

                {/* Reasoning */}
                {t.narrative && (
                  <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
                    {t.narrative}
                  </p>
                )}

                {/* Compact stat tags */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold ${t.signal.side === 'YES' ? 'bg-profit/10 text-profit' : 'bg-loss/10 text-loss'}`}>
                    {t.signal.side}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground font-mono">
                    AI <span className="text-foreground">{(t.signal.aiProbability * 100).toFixed(0)}%</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground font-mono">
                    Mkt <span className="text-foreground">{(t.signal.marketPrice * 100).toFixed(0)}%</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground font-mono">
                    Edge <span className="text-primary">+{(t.signal.edge * 100).toFixed(1)}%</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground font-mono">
                    Bet <span className="text-foreground">${t.signal.recommendedBetSize.toFixed(2)}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

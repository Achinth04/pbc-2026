'use client';
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusDot } from '@/components/ui/status-dot';
import { RunProgress } from '@/components/agent/run-progress';
import { PageHeader } from '@/components/layout/page-header';
import { useAgentStream } from '@/hooks/use-agent-stream';
import { usePolling } from '@/hooks/use-polling';
import { formatDistanceToNow } from 'date-fns';
import { Play, AlertTriangle } from 'lucide-react';

interface AgentStatus {
  latestRun: {
    id: string;
    status: string;
    startedAt: string;
    newsIngested: number;
    marketsScanned: number;
    signalsGenerated: number;
    tradesExecuted: number;
    durationMs: number;
    errors: string[] | null;
  } | null;
  config: {
    mode: string;
    bankroll: number;
    minEdge: number;
    maxBetSize: number;
    maxExposurePct: number;
    maxPositions: number;
  } | null;
}

export default function AgentPage() {
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const { triggerRun, steps, isRunning, error, isDone } = useAgentStream();

  const refresh = useCallback(() => {
    fetch('/api/agent/status').then(r => r.json()).then(d => { setStatus(d); setLoading(false); });
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { if (isDone) refresh(); }, [isDone, refresh]);
  usePolling(refresh, 30000, !isRunning);

  // One-time upgrade: increase exposure limits so predictions are seen more often
  useEffect(() => {
    if (!status?.config) return;
    if (typeof window === 'undefined') return;
    if (localStorage.getItem('exposure_v2')) return;
    fetch('/api/agent/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxExposurePct: 0.8, minEdge: 0.03, maxPositions: 20 }),
    }).then(() => {
      localStorage.setItem('exposure_v2', '1');
      refresh();
    });
  }, [status?.config, refresh]);

  const handleRun = async () => {
    await triggerRun();
    toast.success('Agent run complete', { id: 'agent-run' });
  };

  const toggleMode = async () => {
    const newMode = status?.config?.mode === 'paper' ? 'live' : 'paper';
    await fetch('/api/agent/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: newMode }),
    });
    if (newMode === 'live') toast.warning('Switched to LIVE mode — real USDC on Polygon');
    else toast.success('Switched to Paper mode');
    await refresh();
  };

  const run = status?.latestRun;
  const config = status?.config;

  const runStatusType = run?.status === 'completed' ? 'completed'
    : run?.status === 'failed' ? 'failed'
    : run?.status === 'running' ? 'running'
    : 'pending';

  return (
    <div className="space-y-4">
      <PageHeader
        title="Agent"
        actions={
          <Button onClick={handleRun} disabled={isRunning} size="sm" className="gap-1.5">
            {isRunning ? <>Running<span className="animate-pulse">…</span></> : <><Play className="size-3.5" />Run Now</>}
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Mode toggle */}
          <Card className="bg-card border-border">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Trading Mode</p>
                  {config?.mode === 'live' && (
                    <p className="text-xs text-warning flex items-center gap-1 mt-0.5">
                      <AlertTriangle className="size-3" /> Live mode uses real USDC on Polygon
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">Paper</span>
                  <Switch
                    checked={config?.mode === 'live'}
                    onCheckedChange={toggleMode}
                    className="data-[state=checked]:bg-warning"
                  />
                  <span className="text-sm text-muted-foreground">Live</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Latest run / streaming progress */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                Latest Run
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isRunning || (isDone && steps.length > 0) ? (
                <RunProgress steps={steps} isRunning={isRunning} error={error} />
              ) : run ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusDot status={runStatusType} />
                    <Badge variant={run.status === 'completed' ? 'default' : run.status === 'failed' ? 'destructive' : 'secondary'}>
                      {run.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(run.startedAt))} ago
                      {run.durationMs ? ` · ${(run.durationMs / 1000).toFixed(1)}s` : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    {[
                      { label: 'News Fetched', value: run.newsIngested },
                      { label: 'Markets', value: run.marketsScanned },
                      { label: 'Signals', value: run.signalsGenerated },
                      { label: 'Trades', value: run.tradesExecuted, highlight: run.tradesExecuted > 0 },
                    ].map(s => (
                      <div key={s.label} className="bg-muted/50 rounded px-3 py-2">
                        <p className="text-muted-foreground text-[10px] uppercase tracking-wider">{s.label}</p>
                        <p className={`font-mono tabular-nums font-semibold mt-0.5 text-sm ${s.highlight ? 'text-profit' : ''}`}>{s.value}</p>
                      </div>
                    ))}
                  </div>
                  {run.errors?.[0] && (
                    <p className="text-xs text-loss">{run.errors[0]}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No runs yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Configuration */}
          {config && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                  Configuration
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Bankroll</p>
                    <p className="font-mono tabular-nums font-medium mt-0.5">${config.bankroll.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Min Edge</p>
                    <p className="font-mono tabular-nums font-medium mt-0.5">{((config.minEdge ?? 0) * 100).toFixed(0)}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Max Bet</p>
                    <p className="font-mono tabular-nums font-medium mt-0.5">${config.maxBetSize}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Max Exposure</p>
                    <p className="font-mono tabular-nums font-medium mt-0.5">{((config.maxExposurePct ?? 0.8) * 100).toFixed(0)}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

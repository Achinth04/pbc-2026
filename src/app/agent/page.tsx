'use client';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDistanceToNow } from 'date-fns';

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
  } | null;
}

export default function AgentPage() {
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const refresh = () => fetch('/api/agent/status').then(r => r.json()).then(d => { setStatus(d); setLoading(false); });

  useEffect(() => { refresh(); }, []);

  const triggerRun = async () => {
    setRunning(true);
    toast.loading('Agent starting...', { id: 'agent-run' });
    await fetch('/api/agent/trigger', { method: 'POST' });
    await refresh();
    toast.success('Agent run complete', { id: 'agent-run' });
    setRunning(false);
  };

  const toggleMode = async () => {
    const newMode = status?.config?.mode === 'paper' ? 'live' : 'paper';
    await fetch('/api/agent/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: newMode }),
    });
    if (newMode === 'live') {
      toast.warning('Switched to LIVE mode — real USDC on Polygon');
    } else {
      toast.success('Switched to Paper mode');
    }
    await refresh();
  };

  const run = status?.latestRun;
  const config = status?.config;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Agent Control</h2>
        <Button onClick={triggerRun} disabled={running} className="bg-primary hover:bg-primary/90">
          {running ? 'Running...' : 'Run Now'}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4">
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-sm">Mode</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">Paper</span>
                  <Switch
                    checked={config?.mode === 'live'}
                    onCheckedChange={toggleMode}
                    className="data-[state=checked]:bg-warning"
                  />
                  <span className="text-sm text-muted-foreground">Live</span>
                </div>
                {config?.mode === 'live' && (
                  <p className="text-xs text-warning mt-2">⚠ Live mode uses real USDC on Polygon</p>
                )}
              </CardContent>
            </Card>
          </div>

          {run && (
            <Card className="bg-card border-border">
              <CardHeader><CardTitle className="text-sm">Latest Run</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div><p className="text-muted-foreground">Status</p><Badge variant={run.status === 'completed' ? 'default' : 'destructive'}>{run.status}</Badge></div>
                <div><p className="text-muted-foreground">News Fetched</p><p className="font-mono tabular-nums">{run.newsIngested}</p></div>
                <div><p className="text-muted-foreground">Markets Scanned</p><p className="font-mono tabular-nums">{run.marketsScanned}</p></div>
                <div><p className="text-muted-foreground">Trades Executed</p><p className="font-mono tabular-nums">{run.tradesExecuted}</p></div>
                <div className="col-span-4 text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(run.startedAt))} ago · {((run.durationMs ?? 0) / 1000).toFixed(1)}s
                  {run.errors?.[0] && <p className="text-loss mt-1">{run.errors[0]}</p>}
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="bg-card border-border">
            <CardHeader><CardTitle className="text-sm">Configuration</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div><p className="text-muted-foreground">Bankroll</p><p className="font-mono tabular-nums">${config?.bankroll?.toFixed(2)}</p></div>
              <div><p className="text-muted-foreground">Min Edge</p><p className="font-mono tabular-nums">{((config?.minEdge ?? 0) * 100).toFixed(0)}%</p></div>
              <div><p className="text-muted-foreground">Max Bet</p><p className="font-mono tabular-nums">${config?.maxBetSize}</p></div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

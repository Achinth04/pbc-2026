'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusDot } from '@/components/ui/status-dot';
import { RunProgress } from '@/components/agent/run-progress';
import { useAgentStream } from '@/hooks/use-agent-stream';
import { formatDistanceToNow } from 'date-fns';
import { Play } from 'lucide-react';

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

export function AgentStatusCard() {
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const { triggerRun, steps, isRunning, error, isDone } = useAgentStream();

  const refresh = useCallback(() => {
    fetch('/api/agent/status')
      .then(r => r.json())
      .then(d => { setStatus(d); setLoading(false); });
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Re-fetch after stream completes
  useEffect(() => {
    if (isDone) refresh();
  }, [isDone, refresh]);

  const handleRun = async () => {
    await triggerRun();
  };

  const run = status?.latestRun;
  const config = status?.config;

  const runStatusType = run?.status === 'completed' ? 'completed'
    : run?.status === 'failed' ? 'failed'
    : run?.status === 'running' ? 'running'
    : 'pending';

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
          Agent
        </CardTitle>
        <Button
          size="sm"
          onClick={handleRun}
          disabled={isRunning}
          className="h-7 px-3 gap-1.5 text-xs"
        >
          {isRunning ? (
            <>Running<span className="animate-pulse">…</span></>
          ) : (
            <><Play className="size-3" />Run Now</>
          )}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : isRunning || (isDone && steps.length > 0) ? (
          <RunProgress steps={steps} isRunning={isRunning} error={error} />
        ) : (
          <>
            {/* Last run summary */}
            {run ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <StatusDot status={runStatusType} />
                  <span className="text-xs text-foreground font-medium capitalize">{run.status}</span>
                  <span className="text-xs text-muted-foreground">
                    · {formatDistanceToNow(new Date(run.startedAt))} ago
                    {run.durationMs ? ` · ${(run.durationMs / 1000).toFixed(0)}s` : ''}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  {[
                    { label: 'News', value: run.newsIngested },
                    { label: 'Markets', value: run.marketsScanned },
                    { label: 'Signals', value: run.signalsGenerated },
                    { label: 'Trades', value: run.tradesExecuted, highlight: run.tradesExecuted > 0 },
                  ].map(s => (
                    <div key={s.label} className="bg-muted/50 rounded px-2 py-1.5">
                      <p className="text-muted-foreground text-[10px] uppercase tracking-wider">{s.label}</p>
                      <p className={`font-mono tabular-nums font-semibold mt-0.5 ${s.highlight ? 'text-profit' : ''}`}>{s.value}</p>
                    </div>
                  ))}
                </div>
                {run.errors?.[0] && (
                  <p className="text-[11px] text-loss">{run.errors[0]}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No runs yet. Click Run Now to start.</p>
            )}

            {/* Config row */}
            {config && (
              <div className="flex flex-wrap gap-4 pt-2 border-t border-border text-xs">
                <div>
                  <span className="text-muted-foreground">Bankroll </span>
                  <span className="font-mono tabular-nums font-medium">${config.bankroll.toFixed(0)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Min Edge </span>
                  <span className="font-mono tabular-nums font-medium">{(config.minEdge * 100).toFixed(0)}%</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Max Bet </span>
                  <span className="font-mono tabular-nums font-medium">${config.maxBetSize}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Mode </span>
                  <span className={`font-medium uppercase ${config.mode === 'live' ? 'text-warning' : 'text-muted-foreground'}`}>{config.mode}</span>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

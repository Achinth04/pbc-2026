'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { format, formatDistanceToNow } from 'date-fns';

interface AgentRun {
  id: string;
  startedAt: string;
  completedAt: string | null;
  status: string;
  newsIngested: number;
  marketsScanned: number;
  signalsGenerated: number;
  tradesExecuted: number;
  durationMs: number | null;
  errors: string[] | null;
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive'> = {
  completed: 'default',
  running: 'secondary',
  failed: 'destructive',
};

export default function RunsPage() {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/agent/runs?limit=50')
      .then(r => r.json())
      .then(data => { setRuns(data); setLoading(false); });
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">Agent Run History</h2>
        <p className="text-sm text-muted-foreground mt-1">Each run is triggered by Vercel Cron every 15 minutes.</p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : (
        <div className="space-y-2">
          {runs.map(run => (
            <div key={run.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant={statusVariant[run.status] ?? 'secondary'}>{run.status}</Badge>
                    <span className="text-xs text-muted-foreground font-mono">{run.id.slice(0, 8)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(run.startedAt), 'MMM d, HH:mm:ss')}
                    {' · '}
                    {formatDistanceToNow(new Date(run.startedAt))} ago
                    {' · '}
                    {run.durationMs != null ? `${(run.durationMs / 1000).toFixed(1)}s` : 'running…'}
                  </p>
                  {run.errors?.[0] && (
                    <p className="text-xs text-loss truncate max-w-md">{run.errors[0]}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-right text-xs font-mono tabular-nums shrink-0">
                  <div><span className="text-muted-foreground">News </span><span>{run.newsIngested}</span></div>
                  <div><span className="text-muted-foreground">Markets </span><span>{run.marketsScanned}</span></div>
                  <div><span className="text-muted-foreground">Signals </span><span>{run.signalsGenerated}</span></div>
                  <div>
                    <span className="text-muted-foreground">Trades </span>
                    <span className={run.tradesExecuted > 0 ? 'text-profit' : ''}>{run.tradesExecuted}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {runs.length === 0 && (
            <p className="text-muted-foreground text-sm">No agent runs yet. Click "Run Now" on the Agent page.</p>
          )}
        </div>
      )}
    </div>
  );
}

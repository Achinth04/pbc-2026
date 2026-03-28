'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { StatusDot } from '@/components/ui/status-dot';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { usePolling } from '@/hooks/use-polling';
import { format, formatDistanceToNow } from 'date-fns';
import { History } from 'lucide-react';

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

export default function RunsPage() {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRuns = () => {
    fetch('/api/agent/runs?limit=50')
      .then(r => r.json())
      .then(data => { setRuns(Array.isArray(data) ? data : []); setLoading(false); });
  };

  useEffect(() => { fetchRuns(); }, []);
  usePolling(fetchRuns, 30000);

  const statusDotType = (status: string) =>
    status === 'completed' ? 'completed' : status === 'failed' ? 'failed' : 'running';

  return (
    <div className="space-y-4">
      <PageHeader
        title="Run History"
        description="Each run is triggered by Vercel Cron every 15 minutes."
      />

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : runs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No agent runs yet"
          description='Click "Run Now" on the Agent page to start.'
        />
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/30 hover:bg-muted/30">
                <TableHead className="pl-4 text-[10px] uppercase tracking-wider font-medium">Status</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium">Started</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Duration</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">News</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Markets</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Signals</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right pr-4">Trades</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map(run => (
                <TableRow key={run.id} className="border-border hover:bg-muted/20">
                  <TableCell className="pl-4 py-3">
                    <div className="flex items-center gap-2">
                      <StatusDot status={statusDotType(run.status)} />
                      <div>
                        <p className="text-xs font-medium capitalize">{run.status}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{run.id.slice(0, 8)}</p>
                      </div>
                    </div>
                    {run.errors?.[0] && (
                      <Tooltip>
                        <TooltipTrigger>
                          <p className="text-[10px] text-loss mt-0.5 truncate max-w-[120px] cursor-help text-left">{run.errors[0]}</p>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          <p className="max-w-xs text-xs">{run.errors[0]}</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </TableCell>
                  <TableCell className="py-3">
                    <p className="text-xs text-foreground">{format(new Date(run.startedAt), 'MMM d, HH:mm')}</p>
                    <p className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(run.startedAt))} ago</p>
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <span className="text-xs font-mono tabular-nums text-muted-foreground">
                      {run.durationMs != null ? `${(run.durationMs / 1000).toFixed(1)}s` : '…'}
                    </span>
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <span className="text-xs font-mono tabular-nums">{run.newsIngested}</span>
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <span className="text-xs font-mono tabular-nums">{run.marketsScanned}</span>
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <span className="text-xs font-mono tabular-nums">{run.signalsGenerated}</span>
                  </TableCell>
                  <TableCell className="py-3 text-right pr-4">
                    <span className={`text-xs font-mono tabular-nums font-medium ${run.tradesExecuted > 0 ? 'text-profit' : ''}`}>
                      {run.tradesExecuted}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDistanceToNow } from 'date-fns';
import { ArrowRight } from 'lucide-react';

interface Signal {
  id: string;
  action: string;
  side: string;
  aiProbability: number;
  marketPrice: number;
  edge: number;
  confidence: number;
  skipReason: string | null;
  createdAt: string;
  market?: { question: string; source: string };
}

function ActionBadge({ action, skipReason }: { action: string; skipReason: string | null }) {
  if (action === 'TRADE') return <Badge className="bg-profit/10 text-profit border-profit/20">Buy</Badge>;
  if (skipReason && !skipReason.startsWith('edge ')) return <Badge variant="destructive">Blocked</Badge>;
  return <Badge variant="secondary">Skip</Badge>;
}

export function RecentSignalsTable() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSignals = useCallback(() => {
    fetch('/api/signals?limit=5')
      .then(r => r.json())
      .then(data => { setSignals(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  useEffect(() => { fetchSignals(); }, [fetchSignals]);

  useEffect(() => {
    window.addEventListener('agent-run-complete', fetchSignals);
    return () => window.removeEventListener('agent-run-complete', fetchSignals);
  }, [fetchSignals]);

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
          Recent Signals
        </CardTitle>
        <Link href="/signals" className="text-[11px] text-primary flex items-center gap-0.5 hover:underline">
          View all <ArrowRight className="size-3" />
        </Link>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {loading ? (
          <div className="px-4 space-y-2 pb-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
          </div>
        ) : signals.length === 0 ? (
          <p className="text-xs text-muted-foreground px-4 pb-4">No signals yet. Run the agent.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium pl-4">Market</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Action</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium text-right pr-4">Edge</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {signals.map(signal => (
                <TableRow key={signal.id} className="border-border hover:bg-muted/30">
                  <TableCell className="pl-4 py-2.5">
                    <Tooltip>
                      <TooltipTrigger>
                        <p className="text-xs text-foreground max-w-[160px] truncate cursor-default text-left">
                          {signal.market?.question ?? signal.id.slice(0, 12)}
                        </p>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        <p className="max-w-xs text-xs">{signal.market?.question}</p>
                      </TooltipContent>
                    </Tooltip>
                    <p className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(signal.createdAt))} ago
                    </p>
                  </TableCell>
                  <TableCell className="py-2.5">
                    <ActionBadge action={signal.action} skipReason={signal.skipReason} />
                  </TableCell>
                  <TableCell className="py-2.5 text-right pr-4">
                    <span className={`text-xs font-mono tabular-nums font-medium ${signal.edge >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {signal.edge >= 0 ? '+' : ''}{(signal.edge * 100).toFixed(1)}%
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

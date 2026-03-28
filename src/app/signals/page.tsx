'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ProbabilityBar } from '@/components/ui/probability-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { usePolling } from '@/hooks/use-polling';
import { formatDistanceToNow } from 'date-fns';
import { Zap, ChevronDown, ChevronRight } from 'lucide-react';

interface Signal {
  id: string;
  marketId: string;
  action: string;
  side: string;
  aiProbability: number;
  adjustedProbability: number;
  marketPrice: number;
  edge: number;
  confidence: number;
  recommendedBetSize: number;
  skipReason: string | null;
  reasoning: string | null;
  keyFactors: string[] | null;
  createdAt: string;
  market?: { question: string; source: string };
}

type ActionFilter = 'all' | 'buy' | 'skip' | 'blocked';

function getDisplayAction(signal: Signal): 'buy' | 'skip' | 'blocked' {
  if (signal.action === 'TRADE') return 'buy';
  if (signal.skipReason?.startsWith('edge ')) return 'skip';
  if (signal.skipReason) return 'blocked';
  return 'skip';
}

function ActionBadge({ action }: { action: 'buy' | 'skip' | 'blocked' }) {
  if (action === 'buy') return <Badge className="bg-profit/10 text-profit border-profit/20">Buy</Badge>;
  if (action === 'blocked') return <Badge variant="destructive">Blocked</Badge>;
  return <Badge variant="secondary">Skip</Badge>;
}

export default function SignalsPage() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ActionFilter>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchSignals = () => {
    fetch('/api/signals?limit=100')
      .then(r => r.json())
      .then(data => { setSignals(Array.isArray(data) ? data : []); setLoading(false); });
  };

  useEffect(() => { fetchSignals(); }, []);
  usePolling(fetchSignals, 30000);

  const filtered = signals.filter(s => {
    if (filter === 'all') return true;
    return getDisplayAction(s) === filter;
  });

  const buys = signals.filter(s => getDisplayAction(s) === 'buy').length;
  const skips = signals.filter(s => getDisplayAction(s) === 'skip').length;
  const blocked = signals.filter(s => getDisplayAction(s) === 'blocked').length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Signals"
        description={`${signals.length} total · ${buys} buy · ${skips} skip · ${blocked} blocked`}
        actions={
          <Select value={filter} onValueChange={v => setFilter(v as ActionFilter)}>
            <SelectTrigger className="w-32 h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="buy">Buy</SelectItem>
              <SelectItem value="skip">Skip</SelectItem>
              <SelectItem value="blocked">Blocked</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Zap}
          title={signals.length === 0 ? 'No signals yet' : `No ${filter} signals`}
          description={signals.length === 0 ? 'Run the agent to generate signals.' : 'Try a different filter.'}
        />
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/30 hover:bg-muted/30">
                <TableHead className="pl-4 w-4 text-[10px]"></TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium">Market</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium">Action</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium">Side</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium">AI / Market</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Edge</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Conf.</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right pr-4">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(signal => {
                const displayAction = getDisplayAction(signal);
                const isExpanded = expanded === signal.id;
                return (
                  <>
                    <TableRow
                      key={signal.id}
                      className="border-border hover:bg-muted/20 cursor-pointer"
                      onClick={() => setExpanded(isExpanded ? null : signal.id)}
                    >
                      <TableCell className="pl-4 py-3 w-4 text-muted-foreground">
                        {isExpanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                      </TableCell>
                      <TableCell className="py-3 w-[260px] max-w-[260px]">
                        <Tooltip>
                          <TooltipTrigger>
                            <p className="text-xs text-foreground truncate cursor-default text-left w-full max-w-[240px]">
                              {signal.market?.question ?? signal.marketId}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            <p className="max-w-xs text-xs">{signal.market?.question}</p>
                          </TooltipContent>
                        </Tooltip>
                        {signal.market?.source && (
                          <span className={`text-[10px] font-medium capitalize block mt-0.5 ${
                            signal.market.source === 'gemini' ? 'text-orange-500' :
                            signal.market.source === 'polymarket' ? 'text-purple-500' :
                            'text-muted-foreground'
                          }`}>{signal.market.source}</span>
                        )}
                      </TableCell>
                      <TableCell className="py-3">
                        <ActionBadge action={displayAction} />
                      </TableCell>
                      <TableCell className="py-3">
                        <span className={`text-xs font-semibold ${signal.side === 'YES' ? 'text-profit' : 'text-loss'}`}>
                          {signal.side}
                        </span>
                      </TableCell>
                      <TableCell className="py-3 min-w-[120px]">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                            <span className="w-8">AI</span>
                            <ProbabilityBar value={signal.aiProbability} showLabel={false} color="primary" className="flex-1" />
                            <span className="font-mono tabular-nums w-8">{(signal.aiProbability * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                            <span className="w-8">Mkt</span>
                            <ProbabilityBar value={signal.marketPrice} showLabel={false} color="warning" className="flex-1" />
                            <span className="font-mono tabular-nums w-8">{(signal.marketPrice * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-3 text-right">
                        <span className={`text-xs font-mono tabular-nums font-medium ${signal.edge >= 0 ? 'text-profit' : 'text-loss'}`}>
                          {signal.edge >= 0 ? '+' : ''}{(signal.edge * 100).toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell className="py-3 text-right">
                        <span className="text-xs font-mono tabular-nums text-muted-foreground">
                          {(signal.confidence * 100).toFixed(0)}%
                        </span>
                      </TableCell>
                      <TableCell className="py-3 text-right pr-4">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDistanceToNow(new Date(signal.createdAt))} ago
                        </span>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow key={`${signal.id}-expanded`} className="border-border bg-muted/10 hover:bg-muted/10">
                        <TableCell colSpan={8} className="pl-12 pr-4 py-3">
                          <div className="space-y-2 text-xs">
                            {displayAction === 'buy' && signal.recommendedBetSize > 0 && (
                              <p><span className="text-muted-foreground">Recommended bet: </span><span className="font-mono tabular-nums text-profit font-medium">${signal.recommendedBetSize.toFixed(2)}</span></p>
                            )}
                            {signal.skipReason && (
                              <p><span className="text-muted-foreground">Reason: </span><span className={displayAction === 'blocked' ? 'text-warning' : 'text-muted-foreground'}>{signal.skipReason}</span></p>
                            )}
                            {signal.reasoning && (
                              <p className="text-muted-foreground leading-relaxed max-w-2xl">{signal.reasoning}</p>
                            )}
                            {signal.keyFactors && signal.keyFactors.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {signal.keyFactors.map((f, i) => (
                                  <Badge key={i} variant="outline" className="text-[10px]">{f}</Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

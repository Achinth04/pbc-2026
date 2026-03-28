'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';

interface Signal {
  id: string;
  marketId: string;
  action: string;           // 'TRADE' | 'SKIP'
  side: string;             // 'YES' | 'NO'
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
  market?: {
    question: string;
    source: string;         // 'polymarket' | 'gemini'
  };
}

type ActionFilter = 'all' | 'buy' | 'skip' | 'blocked';

function getDisplayAction(signal: Signal): 'buy' | 'skip' | 'blocked' {
  if (signal.action === 'TRADE') return 'buy';
  // edge.ts returns action:'skip' (low edge) vs action:'blocked' (risk guard),
  // both stored as SKIP in DB. Distinguish by skipReason prefix.
  if (signal.skipReason?.startsWith('edge ')) return 'skip';
  if (signal.skipReason) return 'blocked';
  return 'skip';
}

function ActionBadge({ action }: { action: 'buy' | 'skip' | 'blocked' }) {
  if (action === 'buy') return <Badge className="bg-profit text-background">Buy</Badge>;
  if (action === 'blocked') return <Badge variant="destructive">Blocked</Badge>;
  return <Badge variant="secondary">Skip</Badge>;
}

function SourceBadge({ source }: { source: string }) {
  const label = source === 'gemini' ? 'Gemini' : 'Polymarket';
  return (
    <Badge variant="outline" className="text-xs">
      {label}
    </Badge>
  );
}

function DirectionBadge({ side }: { side: string }) {
  return (
    <Badge variant="outline" className={side === 'YES' ? 'text-profit border-profit/40' : 'text-loss border-loss/40'}>
      {side}
    </Badge>
  );
}

export default function SignalsPage() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ActionFilter>('all');

  useEffect(() => {
    fetch('/api/signals?limit=100')
      .then(r => r.json())
      .then(data => {
        setSignals(data);
        setLoading(false);
      });
  }, []);

  const filtered = signals.filter(s => {
    if (filter === 'all') return true;
    return getDisplayAction(s) === filter;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Signals</h2>
        <Select value={filter} onValueChange={v => setFilter(v as ActionFilter)}>
          <SelectTrigger className="w-36 bg-card border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="buy">Buy</SelectItem>
            <SelectItem value="skip">Skip</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(signal => {
            const displayAction = getDisplayAction(signal);
            return (
              <div key={signal.id} className="bg-card border border-border rounded-lg p-4 space-y-3">
                {/* Header row */}
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium leading-snug flex-1">
                    {signal.market?.question ?? signal.marketId}
                  </p>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(signal.createdAt))} ago
                  </span>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-1.5">
                  <ActionBadge action={displayAction} />
                  <DirectionBadge side={signal.side} />
                  {signal.market?.source && <SourceBadge source={signal.market.source} />}
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">AI Prob</span>
                    <p className="font-mono tabular-nums font-medium">
                      {(signal.aiProbability * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Market Prob</span>
                    <p className="font-mono tabular-nums font-medium">
                      {(signal.marketPrice * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Edge</span>
                    <p className={`font-mono tabular-nums font-medium ${signal.edge >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {signal.edge >= 0 ? '+' : ''}{(signal.edge * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Confidence</span>
                    <p className="font-mono tabular-nums font-medium">
                      {(signal.confidence * 100).toFixed(0)}%
                    </p>
                  </div>
                </div>

                {/* Buy: recommended bet */}
                {displayAction === 'buy' && signal.recommendedBetSize > 0 && (
                  <div className="text-xs">
                    <span className="text-muted-foreground">Recommended Bet: </span>
                    <span className="font-mono tabular-nums text-profit font-medium">
                      ${signal.recommendedBetSize.toFixed(2)}
                    </span>
                  </div>
                )}

                {/* Skip: edge reason */}
                {displayAction === 'skip' && signal.skipReason && (
                  <div className="text-xs">
                    <span className="text-muted-foreground">Skip reason: </span>
                    <span className="text-muted-foreground font-mono">{signal.skipReason}</span>
                  </div>
                )}

                {/* Blocked: block reason */}
                {displayAction === 'blocked' && signal.skipReason && (
                  <div className="text-xs">
                    <span className="text-muted-foreground">Block reason: </span>
                    <span className="text-warning font-mono">{signal.skipReason}</span>
                  </div>
                )}

                {/* AI reasoning */}
                {signal.reasoning && (
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {signal.reasoning}
                  </p>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-muted-foreground text-sm">
              {signals.length === 0
                ? 'No signals yet. Run the agent to generate signals.'
                : `No ${filter} signals found.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDistanceToNow } from 'date-fns';

interface Trade {
  id: string;
  marketId: string;
  mode: string;
  side: string;           // 'YES' | 'NO'
  sizeUsd: number;
  entryPrice: number;
  status: string;
  realizedPnl: number | null;
  createdAt: string;
}

interface Position {
  id: string;
  marketId: string;
  side: string;           // 'YES' | 'NO'
  totalShares: number;
  avgEntryPrice: number;
  totalCost: number;
  market?: { question: string };
}

export default function TradesPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/trades').then(r => r.json()),
      fetch('/api/positions').then(r => r.json()),
    ]).then(([t, p]) => {
      setTrades(t);
      setPositions(p);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Trades</h2>
      <Tabs defaultValue="history">
        <TabsList className="bg-muted">
          <TabsTrigger value="history">Trade History</TabsTrigger>
          <TabsTrigger value="positions">Open Positions ({positions.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-2">
          {loading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : (
            <>
              {trades.map(trade => (
                <div key={trade.id} className="bg-card border border-border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-mono tabular-nums">{trade.marketId.slice(0, 12)}...</p>
                      <p className="text-sm mt-1">
                        <span className={trade.side === 'YES' ? 'text-profit' : 'text-loss'}>
                          {trade.side}
                        </span>
                        {' · '}${trade.sizeUsd.toFixed(2)} at {(trade.entryPrice * 100).toFixed(1)}¢
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant={trade.mode === 'paper' ? 'secondary' : 'default'}>{trade.mode}</Badge>
                      <p className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(trade.createdAt))} ago</p>
                      {trade.realizedPnl !== null && (
                        <p className={`text-sm font-bold tabular-nums ${trade.realizedPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                          {trade.realizedPnl >= 0 ? '+' : ''}${trade.realizedPnl.toFixed(2)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {trades.length === 0 && <p className="text-muted-foreground">No trades yet. Run the agent to generate signals.</p>}
            </>
          )}
        </TabsContent>

        <TabsContent value="positions" className="space-y-2">
          {loading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : (
            <>
              {positions.map(pos => (
                <div key={pos.id} className="bg-card border border-border rounded-lg p-4">
                  <p className="text-sm">{pos.market?.question ?? pos.marketId}</p>
                  <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                    {pos.side} · ${pos.totalCost.toFixed(2)} · avg {(pos.avgEntryPrice * 100).toFixed(1)}¢
                  </p>
                </div>
              ))}
              {positions.length === 0 && <p className="text-muted-foreground">No open positions.</p>}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

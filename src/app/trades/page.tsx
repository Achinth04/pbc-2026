'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { formatDistanceToNow } from 'date-fns';
import { ArrowLeftRight } from 'lucide-react';

interface Trade {
  id: string;
  marketId: string;
  mode: string;
  side: string;
  sizeUsd: number;
  entryPrice: number;
  status: string;
  realizedPnl: number | null;
  createdAt: string;
}

interface Position {
  id: string;
  marketId: string;
  side: string;
  totalShares: number;
  avgEntryPrice: number;
  totalCost: number;
  unrealizedPnl: number | null;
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
      setTrades(Array.isArray(t) ? t : []);
      setPositions(Array.isArray(p) ? p : []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader title="Trades" />

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">Trade History</TabsTrigger>
          <TabsTrigger value="positions">Positions ({positions.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="mt-4">
          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : trades.length === 0 ? (
            <EmptyState icon={ArrowLeftRight} title="No trades yet" description="Run the agent to execute paper trades." />
          ) : (
            <div className="border border-border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-border bg-muted/30 hover:bg-muted/30">
                    <TableHead className="pl-4 text-[10px] uppercase tracking-wider font-medium">Market</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium">Side</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Size</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Entry</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium">Status</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">P&L</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right pr-4">Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trades.map(trade => (
                    <TableRow key={trade.id} className="border-border hover:bg-muted/20">
                      <TableCell className="pl-4 py-2.5">
                        <p className="text-xs font-mono text-muted-foreground">{trade.marketId.slice(0, 10)}…</p>
                        <Badge variant={trade.mode === 'paper' ? 'secondary' : 'default'} className="text-[9px] mt-0.5">{trade.mode}</Badge>
                      </TableCell>
                      <TableCell className="py-2.5">
                        <span className={`text-xs font-semibold ${trade.side === 'YES' ? 'text-profit' : 'text-loss'}`}>
                          {trade.side}
                        </span>
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        <span className="text-xs font-mono tabular-nums">${trade.sizeUsd.toFixed(2)}</span>
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        <span className="text-xs font-mono tabular-nums">{(trade.entryPrice * 100).toFixed(1)}¢</span>
                      </TableCell>
                      <TableCell className="py-2.5">
                        <Badge
                          variant={trade.status === 'filled' ? 'default' : trade.status === 'settled' ? 'outline' : 'secondary'}
                          className="text-[9px]"
                        >
                          {trade.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        {trade.realizedPnl !== null ? (
                          <span className={`text-xs font-mono tabular-nums font-medium ${trade.realizedPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                            {trade.realizedPnl >= 0 ? '+' : ''}${trade.realizedPnl.toFixed(2)}
                          </span>
                        ) : <span className="text-muted-foreground text-xs">—</span>}
                      </TableCell>
                      <TableCell className="py-2.5 text-right pr-4">
                        <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(trade.createdAt))} ago</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="positions" className="mt-4">
          {loading ? (
            <Skeleton className="h-48 w-full" />
          ) : positions.length === 0 ? (
            <EmptyState icon={ArrowLeftRight} title="No open positions" description="Positions appear when the agent executes trades." />
          ) : (
            <div className="border border-border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-border bg-muted/30 hover:bg-muted/30">
                    <TableHead className="pl-4 text-[10px] uppercase tracking-wider font-medium">Market</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium">Side</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Shares</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Avg Entry</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Cost</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right pr-4">Unrealized P&L</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {positions.map(pos => (
                    <TableRow key={pos.id} className="border-border hover:bg-muted/20">
                      <TableCell className="pl-4 py-2.5 max-w-[280px]">
                        <p className="text-xs text-foreground line-clamp-2">{pos.market?.question ?? pos.marketId}</p>
                      </TableCell>
                      <TableCell className="py-2.5">
                        <span className={`text-xs font-semibold ${pos.side === 'YES' ? 'text-profit' : 'text-loss'}`}>{pos.side}</span>
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        <span className="text-xs font-mono tabular-nums">{pos.totalShares.toFixed(2)}</span>
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        <span className="text-xs font-mono tabular-nums">{(pos.avgEntryPrice * 100).toFixed(1)}¢</span>
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        <span className="text-xs font-mono tabular-nums">${pos.totalCost.toFixed(2)}</span>
                      </TableCell>
                      <TableCell className="py-2.5 text-right pr-4">
                        {pos.unrealizedPnl !== null ? (
                          <span className={`text-xs font-mono tabular-nums font-medium ${(pos.unrealizedPnl ?? 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                            {(pos.unrealizedPnl ?? 0) >= 0 ? '+' : ''}${(pos.unrealizedPnl ?? 0).toFixed(2)}
                          </span>
                        ) : <span className="text-muted-foreground text-xs">—</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

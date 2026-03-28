'use client';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { Scale } from 'lucide-react';

interface ComparePair {
  geminiId: string;
  geminiTitle: string;
  geminiTicker: string;
  geminiContractLabel: string;
  geminiPrice: number;
  polymarketId: string;
  polymarketQuestion: string;
  polymarketSlug: string;
  polymarketPrice: number;
  delta: number;
}

function DeltaCell({ delta }: { delta: number }) {
  const pct = (delta * 100).toFixed(1);
  const intensity = Math.min(delta / 0.15, 1);
  const style = delta > 0.10
    ? 'text-warning font-semibold'
    : delta > 0.05
    ? 'text-warning/80 font-medium'
    : 'text-muted-foreground';
  return <span className={`text-xs font-mono tabular-nums ${style}`}>{pct}%</span>;
}

export default function ComparePage() {
  const [pairs, setPairs] = useState<ComparePair[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/compare')
      .then(r => r.json())
      .then(data => {
        if (data?.error) setError(data.error as string);
        else setPairs(data as ComparePair[]);
      })
      .catch(() => setError('Request failed — check network or API keys'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Price Comparison"
        description="Markets matched between Gemini and Polymarket — sorted by divergence"
      />

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : error ? (
        <div className="border border-border rounded-lg p-4">
          <p className="text-loss text-sm">{error}</p>
        </div>
      ) : pairs.length === 0 ? (
        <EmptyState
          icon={Scale}
          title="No significant divergences"
          description="No divergences above 2% found. Markets may be well-aligned right now."
        />
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border bg-muted/30 hover:bg-muted/30">
                <TableHead className="pl-4 text-[10px] uppercase tracking-wider font-medium w-6">#</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium">Market</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Gemini</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Polymarket</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right pr-4">Δ Delta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pairs.map((pair, i) => (
                <TableRow key={`${pair.geminiId}-${pair.polymarketId}`} className="border-border hover:bg-muted/20">
                  <TableCell className="pl-4 py-3 text-xs text-muted-foreground font-mono">{i + 1}</TableCell>
                  <TableCell className="py-3 max-w-[280px]">
                    <p className="text-xs text-foreground leading-snug">{pair.geminiTitle}</p>
                    {pair.polymarketQuestion !== pair.geminiTitle && (
                      <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                        PM: {pair.polymarketQuestion}
                      </p>
                    )}
                    <p className="text-[10px] text-muted-foreground/50 mt-0.5 font-mono">{pair.geminiTicker}</p>
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <span className="text-sm font-mono tabular-nums font-semibold text-primary">
                      {(pair.geminiPrice * 100).toFixed(1)}¢
                    </span>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{pair.geminiContractLabel}</p>
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <span className="text-sm font-mono tabular-nums font-semibold text-chart-2">
                      {(pair.polymarketPrice * 100).toFixed(1)}¢
                    </span>
                  </TableCell>
                  <TableCell className="py-3 text-right pr-4">
                    <DeltaCell delta={pair.delta} />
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

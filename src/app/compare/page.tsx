'use client';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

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

function PriceTag({
  label,
  price,
  colorClass,
}: {
  label: string;
  price: number;
  colorClass: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-base font-semibold font-mono tabular-nums ${colorClass}`}>
        {(price * 100).toFixed(1)}¢
      </span>
    </div>
  );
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
      <div>
        <h2 className="text-2xl font-bold">Price Comparison</h2>
        <p className="text-muted-foreground text-sm mt-0.5">
          Keyword-matched markets between Gemini and Polymarket — sorted by divergence
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-loss text-sm">{error}</p>
        </div>
      ) : pairs.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">
            No divergences above 2% found. Markets may be well-aligned right now.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pairs.map((pair, i) => (
            <div
              key={`${pair.geminiId}-${pair.polymarketId}`}
              className="bg-card border border-border rounded-lg p-4"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug">{pair.geminiTitle}</p>
                  {pair.polymarketQuestion !== pair.geminiTitle && (
                    <p className="text-xs text-muted-foreground mt-0.5 leading-snug truncate">
                      PM: {pair.polymarketQuestion}
                    </p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground shrink-0 pt-0.5">
                  #{i + 1}
                </span>
              </div>

              {/* Price row */}
              <div className="mt-3 flex items-end gap-8">
                <PriceTag label={`Gemini (${pair.geminiContractLabel})`} price={pair.geminiPrice} colorClass="text-blue-400" />
                <PriceTag
                  label="Polymarket"
                  price={pair.polymarketPrice}
                  colorClass="text-purple-400"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">Δ Delta</span>
                  <span className="text-base font-semibold font-mono tabular-nums text-warning">
                    {(pair.delta * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Ticker */}
              <p className="text-xs text-muted-foreground mt-2">
                {pair.geminiTicker} · polymarket.com/event/{pair.polymarketSlug}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

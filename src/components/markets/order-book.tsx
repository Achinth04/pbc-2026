'use client';
import { useEffect, useState } from 'react';

interface OrderLevel {
  price: string;
  amount: string;
}

interface BookData {
  book: {
    bids: OrderLevel[];
    asks: OrderLevel[];
  };
  ticker: {
    bid: string;
    ask: string;
    last: string;
  };
}

interface OrderBookProps {
  symbol: string;
}

export function OrderBook({ symbol }: OrderBookProps) {
  const [data, setData] = useState<BookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/gemini-pm/book/${symbol}`)
      .then(r => r.json())
      .then((d: BookData & { error?: string }) => {
        if (d.error) {
          setError(d.error);
        } else {
          setData(d);
        }
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load order book');
        setLoading(false);
      });
  }, [symbol]);

  if (loading) {
    return <p className="text-xs text-muted-foreground py-2 pl-1">Loading order book...</p>;
  }

  if (error || !data) {
    return <p className="text-xs text-muted-foreground py-2 pl-1">No market depth — no orders placed yet</p>;
  }

  const topBids = data.book.bids.slice(0, 5);
  const topAsks = data.book.asks.slice(0, 5);

  const spread =
    data.book.asks[0] && data.book.bids[0]
      ? (parseFloat(data.book.asks[0].price) - parseFloat(data.book.bids[0].price)) * 100
      : null;

  return (
    <div className="mt-2 border-t border-border pt-2 px-1">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground">Order Book</span>
        {spread !== null && (
          <span className="text-xs text-muted-foreground font-mono tabular-nums">
            Spread: {spread.toFixed(2)}¢
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Bids</p>
          {topBids.length === 0 ? (
            <p className="text-xs text-muted-foreground">—</p>
          ) : (
            <div className="space-y-0.5">
              {topBids.map((b, i) => (
                <div key={i} className="flex justify-between text-xs font-mono tabular-nums">
                  <span className="text-profit">{(parseFloat(b.price) * 100).toFixed(2)}¢</span>
                  <span className="text-muted-foreground">{parseFloat(b.amount).toFixed(0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1">Asks</p>
          {topAsks.length === 0 ? (
            <p className="text-xs text-muted-foreground">—</p>
          ) : (
            <div className="space-y-0.5">
              {topAsks.map((a, i) => (
                <div key={i} className="flex justify-between text-xs font-mono tabular-nums">
                  <span className="text-loss">{(parseFloat(a.price) * 100).toFixed(2)}¢</span>
                  <span className="text-muted-foreground">{parseFloat(a.amount).toFixed(0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

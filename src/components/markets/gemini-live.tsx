'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { OrderBook } from './order-book';

interface GeminiContract {
  instrumentSymbol: string;
  label: string;
  prices: {
    bestBid: string | null;
    bestAsk: string | null;
  };
}

interface GeminiEvent {
  id: string;
  title: string;
  category: string;
  status: string;
  resolvedAt: string | null;
  liquidity: string;
  contracts: GeminiContract[];
}

export function GeminiLiveMarkets() {
  const [events, setEvents] = useState<GeminiEvent[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [type, setType] = useState('active');
  const [loading, setLoading] = useState(true);
  const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/gemini-pm/categories')
      .then(r => r.json())
      .then((data: { categories: string[] }) => setCategories(data.categories ?? []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/gemini-pm/events?type=${type}`)
      .then(r => r.json())
      .then((data: { data: GeminiEvent[] }) => {
        setEvents(data.data ?? []);
        setLoading(false);
      })
      .catch(() => {
        setEvents([]);
        setLoading(false);
      });
  }, [type]);

  const filtered = selectedCategory === 'all'
    ? events
    : events.filter(e => e.category === selectedCategory);

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <Select value={type} onValueChange={(v) => v && setType(v)}>
          <SelectTrigger className="w-36 bg-card border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="new">Newly Listed</SelectItem>
            <SelectItem value="settled">Recently Settled</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedCategory} onValueChange={(v) => v && setSelectedCategory(v)}>
          <SelectTrigger className="w-40 bg-card border-border">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <p className="text-xs text-muted-foreground">
        Live data from Gemini Prediction Markets API • {filtered.length} events
      </p>

      {loading ? <p className="text-muted-foreground text-sm">Loading Gemini markets...</p> : (
        <>
          {filtered.map(event => (
            <div key={event.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium">{event.title}</p>
                  <div className="flex gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">Gemini</Badge>
                    {event.category && <Badge variant="secondary" className="text-xs">{event.category}</Badge>}
                    {type === 'new' && <Badge className="bg-profit text-background text-xs">NEW</Badge>}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Exp: {event.resolvedAt ? new Date(event.resolvedAt).toLocaleDateString() : '—'}
                </p>
              </div>
              {event.contracts?.length > 0 && (
                <div className="mt-3 space-y-1">
                  {event.contracts.map(c => {
                    const hasLiquidity = !!(c.prices.bestBid || c.prices.bestAsk);
                    const canExpand = event.status !== 'settled' && hasLiquidity;
                    return (
                      <div key={c.instrumentSymbol}>
                        <div
                          className={`flex items-center justify-between text-xs rounded px-1 py-0.5 -mx-1 ${canExpand ? 'cursor-pointer hover:bg-muted/30' : ''}`}
                          onClick={() => canExpand && setExpandedSymbol(
                            expandedSymbol === c.instrumentSymbol ? null : c.instrumentSymbol
                          )}
                        >
                          <span className="text-muted-foreground">{c.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono tabular-nums text-profit">
                              {c.prices.bestBid ? `${(parseFloat(c.prices.bestBid) * 100).toFixed(1)}¢` : '—'}
                              {' / '}
                              {c.prices.bestAsk ? `${(parseFloat(c.prices.bestAsk) * 100).toFixed(1)}¢` : '—'}
                            </span>
                            {canExpand && (
                              <span className="text-muted-foreground">
                                {expandedSymbol === c.instrumentSymbol ? '▲' : '▼'}
                              </span>
                            )}
                          </div>
                        </div>
                        {canExpand && expandedSymbol === c.instrumentSymbol && (
                          <OrderBook symbol={c.instrumentSymbol} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && <p className="text-muted-foreground">No Gemini events found.</p>}
        </>
      )}
    </div>
  );
}

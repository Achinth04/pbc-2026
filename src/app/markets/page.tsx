'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GeminiLiveMarkets } from '@/components/markets/gemini-live';
import { Skeleton } from '@/components/ui/skeleton';

interface Market {
  id: string;
  source: string;
  question: string;
  category: string | null;
  liquidity: number | null;
  active: boolean;
  updatedAt: string;
}

export default function MarketsPage() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [source, setSource] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const url = source === 'all' ? '/api/markets' : `/api/markets?source=${source}`;
    fetch(url).then(r => r.json()).then(data => { setMarkets(data); setLoading(false); });
  }, [source]);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Markets</h2>

      <Tabs defaultValue="tracked">
        <TabsList className="bg-gray-900">
          <TabsTrigger value="tracked">Tracked Markets ({markets.length})</TabsTrigger>
          <TabsTrigger value="gemini-live">Gemini Live</TabsTrigger>
        </TabsList>

        <TabsContent value="tracked" className="space-y-4">
          <div className="flex items-center justify-end">
            <Select value={source} onValueChange={(value) => setSource(value ?? 'all')}>
              <SelectTrigger className="w-40 bg-gray-900 border-gray-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="gemini">Gemini</SelectItem>
                <SelectItem value="polymarket">Polymarket</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full bg-gray-800" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {markets.map(market => (
                <div key={market.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm">{market.question}</p>
                    <div className="flex gap-2 shrink-0">
                      <Badge variant="outline" className="text-xs">
                        {market.source}
                      </Badge>
                      {market.category && (
                        <Badge variant="secondary" className="text-xs">
                          {market.category}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {market.liquidity && (
                    <p className="text-xs text-gray-500 mt-1">
                      Liquidity: ${market.liquidity.toFixed(0)}
                    </p>
                  )}
                </div>
              ))}
              {markets.length === 0 && <p className="text-gray-500">No markets found. Run the agent to populate markets.</p>}
            </div>
          )}
        </TabsContent>

        <TabsContent value="gemini-live">
          <GeminiLiveMarkets />
        </TabsContent>
      </Tabs>
    </div>
  );
}

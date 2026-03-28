'use client';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/layout/page-header';
import { GeminiLiveMarkets } from '@/components/markets/gemini-live';
import { formatDistanceToNow } from 'date-fns';
import { TrendingUp, Search } from 'lucide-react';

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
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url = source === 'all' ? '/api/markets' : `/api/markets?source=${source}`;
    fetch(url).then(r => r.json()).then(data => {
      setMarkets(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, [source]);

  const filtered = markets.filter(m =>
    !search || m.question.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Markets" description={`${markets.length} tracked markets`} />

      <Tabs defaultValue="tracked">
        <div className="flex items-center justify-between gap-4">
          <TabsList>
            <TabsTrigger value="tracked">Tracked</TabsTrigger>
            <TabsTrigger value="gemini-live">Gemini Live</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="tracked" className="mt-4 space-y-3">
          {/* Filters */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search markets…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 h-8 text-sm bg-card border border-border rounded text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <Select value={source} onValueChange={v => setSource(v ?? 'all')}>
              <SelectTrigger className="w-36 h-8 text-sm">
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
            <div className="border border-border rounded-lg overflow-hidden">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-none border-b border-border last:border-0" />)}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No markets found"
              description={search ? 'Try a different search term.' : 'Run the agent to populate markets.'}
            />
          ) : (
            <div className="border border-border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-border bg-muted/30 hover:bg-muted/30">
                    <TableHead className="pl-4 text-[10px] uppercase tracking-wider font-medium">Market</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium">Source</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium">Category</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right">Liquidity</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-medium text-right pr-4">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(market => (
                    <TableRow key={market.id} className="border-border hover:bg-muted/20">
                      <TableCell className="pl-4 py-2.5 max-w-[340px]">
                        <p className="text-sm text-foreground leading-snug line-clamp-2">{market.question}</p>
                      </TableCell>
                      <TableCell className="py-2.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] capitalize ${
                            market.source === 'gemini' ? 'border-orange-500/30 text-orange-500 bg-orange-500/5' :
                            market.source === 'polymarket' ? 'border-purple-500/30 text-purple-500 bg-purple-500/5' :
                            ''
                          }`}
                        >{market.source}</Badge>
                      </TableCell>
                      <TableCell className="py-2.5">
                        {market.category ? (
                          <Badge variant="secondary" className="text-[10px]">{market.category}</Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell className="py-2.5 text-right">
                        {market.liquidity ? (
                          <span className="text-xs font-mono tabular-nums text-foreground">
                            ${market.liquidity >= 1000
                              ? `${(market.liquidity / 1000).toFixed(0)}k`
                              : market.liquidity.toFixed(0)}
                          </span>
                        ) : <span className="text-muted-foreground text-xs">—</span>}
                      </TableCell>
                      <TableCell className="py-2.5 text-right pr-4">
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(market.updatedAt))} ago
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="gemini-live" className="mt-4">
          <GeminiLiveMarkets />
        </TabsContent>
      </Tabs>
    </div>
  );
}

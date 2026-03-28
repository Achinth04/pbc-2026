'use client';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';

interface AgentStatus {
  latestRun: {
    id: string;
    status: string;
    startedAt: string;
    newsIngested: number;
    marketsScanned: number;
    signalsGenerated: number;
    tradesExecuted: number;
    durationMs: number;
    errors: string[] | null;
  } | null;
  config: {
    mode: string;
    enabled?: boolean;
    bankroll: number;
    minEdge: number;
    maxBetSize: number;
  } | null;
}

export default function AgentPage() {
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [running, setRunning] = useState(false);

  const refresh = () => fetch('/api/agent/status').then(r => r.json()).then(setStatus);

  useEffect(() => { refresh(); }, []);

  const triggerRun = async () => {
    setRunning(true);
    await fetch('/api/agent/trigger', { method: 'POST' });
    await refresh();
    setRunning(false);
  };

  const toggleMode = async () => {
    const newMode = status?.config?.mode === 'paper' ? 'live' : 'paper';
    await fetch('/api/agent/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: newMode }),
    });
    await refresh();
  };

  const toggleEnabled = async () => {
    await fetch('/api/agent/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !status?.config?.enabled }),
    });
    await refresh();
  };

  const run = status?.latestRun;
  const config = status?.config;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Agent Control</h2>
        <Button onClick={triggerRun} disabled={running} className="bg-blue-600 hover:bg-blue-700">
          {running ? 'Running...' : 'Run Now'}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader><CardTitle className="text-sm">Mode</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-400">Paper</span>
              <Switch
                checked={config?.mode === 'live'}
                onCheckedChange={toggleMode}
                className="data-[state=checked]:bg-orange-500"
              />
              <span className="text-sm text-gray-400">Live</span>
            </div>
            {config?.mode === 'live' && (
              <p className="text-xs text-orange-400 mt-2">⚠ Live mode uses real USDC on Polygon</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader><CardTitle className="text-sm">Agent Enabled</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Switch checked={config?.enabled ?? false} onCheckedChange={toggleEnabled} />
              <Badge variant={config?.enabled ? 'default' : 'secondary'}>
                {config?.enabled ? 'Active' : 'Paused'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {run && (
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader><CardTitle className="text-sm">Latest Run</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-4 gap-4 text-sm">
            <div><p className="text-gray-400">Status</p><Badge variant={run.status === 'completed' ? 'default' : 'destructive'}>{run.status}</Badge></div>
            <div><p className="text-gray-400">News Fetched</p><p className="font-mono">{run.newsIngested}</p></div>
            <div><p className="text-gray-400">Markets Scanned</p><p className="font-mono">{run.marketsScanned}</p></div>
            <div><p className="text-gray-400">Trades Executed</p><p className="font-mono">{run.tradesExecuted}</p></div>
            <div className="col-span-4 text-xs text-gray-500">
              {formatDistanceToNow(new Date(run.startedAt))} ago · {((run.durationMs ?? 0) / 1000).toFixed(1)}s
              {run.errors?.[0] && <p className="text-red-400 mt-1">{run.errors[0]}</p>}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-gray-900 border-gray-800">
        <CardHeader><CardTitle className="text-sm">Configuration</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-3 gap-4 text-sm">
          <div><p className="text-gray-400">Bankroll</p><p className="font-mono">${config?.bankroll?.toFixed(2)}</p></div>
          <div><p className="text-gray-400">Min Edge</p><p className="font-mono">{((config?.minEdge ?? 0) * 100).toFixed(0)}%</p></div>
          <div><p className="text-gray-400">Max Bet</p><p className="font-mono">${config?.maxBetSize}</p></div>
        </CardContent>
      </Card>
    </div>
  );
}

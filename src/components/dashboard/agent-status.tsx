'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function AgentStatusCard() {
  const [data, setData] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetch('/api/agent/status')
      .then(r => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  async function handleRunNow() {
    setRunning(true);
    try {
      const res = await fetch('/api/agent/trigger', { method: 'POST' });
      const result = await res.json();
      setData(result);
    } finally {
      setRunning(false);
    }
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Agent Status
        </CardTitle>
        <button
          onClick={handleRunNow}
          disabled={running}
          className="text-xs px-3 py-1.5 rounded-md border border-border bg-accent text-foreground hover:bg-accent/80 hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {running ? 'Running...' : 'Run Now'}
        </button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : (
          <pre className="text-xs bg-background rounded-md p-3 overflow-auto max-h-64 text-foreground/80 whitespace-pre-wrap border border-border">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}

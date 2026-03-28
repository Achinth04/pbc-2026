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
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs font-medium text-gray-400 uppercase tracking-wider">
          Agent Status
        </CardTitle>
        <button
          onClick={handleRunNow}
          disabled={running}
          className="text-xs px-3 py-1.5 rounded-md border border-gray-600 bg-gray-700 text-gray-200 hover:bg-gray-600 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {running ? 'Running...' : 'Run Now'}
        </button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full bg-gray-800" />
            <Skeleton className="h-4 w-3/4 bg-gray-800" />
            <Skeleton className="h-4 w-1/2 bg-gray-800" />
          </div>
        ) : (
          <pre className="text-xs bg-gray-950 rounded-md p-3 overflow-auto max-h-64 text-gray-300 whitespace-pre-wrap border border-gray-700">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}

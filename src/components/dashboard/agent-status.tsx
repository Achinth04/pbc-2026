'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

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
        <CardTitle className="text-sm text-gray-400">Agent Status</CardTitle>
        <Button size="sm" onClick={handleRunNow} disabled={running}>
          {running ? 'Running...' : 'Run Now'}
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-gray-500 text-sm">Loading...</p>
        ) : (
          <pre className="text-xs overflow-auto max-h-64 text-gray-300 whitespace-pre-wrap">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}

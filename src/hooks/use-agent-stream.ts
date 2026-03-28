'use client';
import { useState, useCallback, useRef } from 'react';
import type { AgentStepEvent } from '@/lib/agent/core';

export interface StreamStep extends AgentStepEvent {
  id: number;
}

// Module-level cache — persists across component remounts within the SPA session
let _cachedSteps: StreamStep[] = [];
let _cachedIsDone = false;
let _cachedError: string | null = null;

export function useAgentStream() {
  const [steps, setSteps] = useState<StreamStep[]>(_cachedSteps);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(_cachedError);
  const [isDone, setIsDone] = useState(_cachedIsDone);
  const idRef = useRef(0);

  const triggerRun = useCallback(async () => {
    _cachedSteps = [];
    _cachedIsDone = false;
    _cachedError = null;
    setSteps([]);
    setError(null);
    setIsDone(false);
    setIsRunning(true);

    try {
      const res = await fetch('/api/agent/stream', { method: 'POST' });
      if (!res.ok || !res.body) throw new Error('Stream failed to start');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event: AgentStepEvent = JSON.parse(line.slice(6));
            setSteps(prev => {
              const idx = prev.findIndex(s => s.step === event.step && s.status !== 'completed');
              let next: StreamStep[];
              if (idx >= 0) {
                next = [...prev];
                next[idx] = { ...event, id: next[idx].id };
              } else {
                next = [...prev, { ...event, id: idRef.current++ }];
              }
              _cachedSteps = next;
              return next;
            });
          } catch {
            // ignore parse errors
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      _cachedError = msg;
      setError(msg);
    } finally {
      _cachedIsDone = true;
      setIsRunning(false);
      setIsDone(true);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('agent-run-complete'));
      }
    }
  }, []);

  return { triggerRun, steps, isRunning, error, isDone };
}

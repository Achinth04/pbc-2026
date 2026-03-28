'use client';
import { CheckCircle, Circle, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StreamStep } from '@/hooks/use-agent-stream';

const STEP_LABELS = [
  'Ingesting news',
  'Fetching markets',
  'Saving markets to DB',
  'Loading unprocessed news',
  'AI matching news to markets',
  'Saving news-market links',
  'Estimating probabilities (AI)',
  'Scoring edge & generating signals',
  'Executing trades',
];

interface RunProgressProps {
  steps: StreamStep[];
  isRunning: boolean;
  error?: string | null;
}

export function RunProgress({ steps, isRunning, error }: RunProgressProps) {
  const getStepStatus = (stepIdx: number) => {
    const step = steps.find(s => s.step === stepIdx + 1);
    if (!step) return isRunning && stepIdx === 0 ? 'waiting' : 'pending';
    return step.status;
  };

  const latestCounts = steps.reduce((acc, s) => ({
    ...acc,
    ...(s.counts ?? {}),
  }), {} as Record<string, number>);

  const activeStep = steps[steps.length - 1];

  return (
    <div className="space-y-3">
      {/* Overall progress */}
      {isRunning && activeStep && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3 animate-spin text-primary" />
          <span>{activeStep.label}{activeStep.detail ? ` — ${activeStep.detail}` : ''}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 text-xs text-loss">
          <XCircle className="size-3" />
          <span>{error}</span>
        </div>
      )}

      {/* Step list */}
      <div className="space-y-1">
        {STEP_LABELS.map((label, i) => {
          const status = getStepStatus(i);
          const stepData = steps.find(s => s.step === i + 1);
          const isActive = status === 'running';
          const isDone = status === 'completed';
          const isFailed = status === 'error';

          return (
            <div key={i} className="flex items-start gap-2.5 py-0.5">
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle className="size-3.5 text-profit" />
                ) : isFailed ? (
                  <XCircle className="size-3.5 text-loss" />
                ) : isActive ? (
                  <Loader2 className="size-3.5 text-primary animate-spin" />
                ) : (
                  <Circle className={cn('size-3.5', status === 'pending' ? 'text-muted-foreground/30' : 'text-muted-foreground/50')} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={cn(
                  'text-xs',
                  isDone ? 'text-foreground' : isActive ? 'text-foreground font-medium' : 'text-muted-foreground'
                )}>
                  {label}
                </p>
                {stepData?.detail && (isDone || isActive) && (
                  <p className="text-[10px] text-muted-foreground">{stepData.detail}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary counts */}
      {Object.keys(latestCounts).length > 0 && (
        <div className="flex flex-wrap gap-3 pt-1 border-t border-border text-xs font-mono tabular-nums text-muted-foreground">
          {latestCounts.newsIngested != null && <span>News: {latestCounts.newsIngested}</span>}
          {latestCounts.marketsScanned != null && <span>Markets: {latestCounts.marketsScanned}</span>}
          {latestCounts.signalsGenerated != null && <span>Signals: {latestCounts.signalsGenerated}</span>}
          {latestCounts.tradesExecuted != null && <span className={latestCounts.tradesExecuted > 0 ? 'text-profit' : ''}>Trades: {latestCounts.tradesExecuted}</span>}
        </div>
      )}
    </div>
  );
}

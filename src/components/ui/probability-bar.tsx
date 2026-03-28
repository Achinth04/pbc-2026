import { cn } from '@/lib/utils';

interface ProbabilityBarProps {
  value: number; // 0-1
  className?: string;
  showLabel?: boolean;
  color?: 'primary' | 'profit' | 'loss' | 'warning';
}

const colorMap = {
  primary: 'bg-primary',
  profit: 'bg-profit',
  loss: 'bg-loss',
  warning: 'bg-warning',
};

export function ProbabilityBar({ value, className, showLabel = true, color = 'primary' }: ProbabilityBarProps) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all', colorMap[color])}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-mono tabular-nums text-muted-foreground w-9 text-right">
          {pct.toFixed(0)}%
        </span>
      )}
    </div>
  );
}

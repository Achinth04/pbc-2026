import { cn } from '@/lib/utils';

type StatusType = 'online' | 'running' | 'completed' | 'failed' | 'pending' | 'warning';

const colorMap: Record<StatusType, string> = {
  online: 'bg-profit',
  completed: 'bg-profit',
  running: 'bg-primary animate-pulse',
  pending: 'bg-muted-foreground',
  failed: 'bg-loss',
  warning: 'bg-warning',
};

interface StatusDotProps {
  status: StatusType;
  className?: string;
}

export function StatusDot({ status, className }: StatusDotProps) {
  return (
    <span
      className={cn('inline-block size-1.5 rounded-full shrink-0', colorMap[status], className)}
    />
  );
}

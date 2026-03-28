import { cn } from '@/lib/utils';

interface StatItemProps {
  label: string;
  value: string | number;
  valueClass?: string;
  subtext?: string;
}

export function StatItem({ label, value, valueClass, subtext }: StatItemProps) {
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">{label}</span>
      <span className={cn('text-sm font-semibold font-mono tabular-nums text-foreground', valueClass)}>
        {value}
      </span>
      {subtext && <span className="text-[10px] text-muted-foreground">{subtext}</span>}
    </div>
  );
}

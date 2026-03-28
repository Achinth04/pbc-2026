'use client';
import { useEffect, useState, useCallback } from 'react';
import { StatItem } from '@/components/ui/stat-item';
import { StatusDot } from '@/components/ui/status-dot';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface Stats {
  totalTrades: number;
  exposure: number;
  openPositions: number;
  agentRunCount: number;
  totalPnl: number;
  mode: string;
}

export function DashboardStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  const fetchStats = useCallback(() => {
    fetch('/api/dashboard/stats').then(r => r.json()).then(setStats);
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  useEffect(() => {
    window.addEventListener('agent-run-complete', fetchStats);
    return () => window.removeEventListener('agent-run-complete', fetchStats);
  }, [fetchStats]);

  if (!stats) return <Skeleton className="h-12 w-full rounded-lg" />;

  const pnlPositive = stats.totalPnl >= 0;

  return (
    <div className="flex flex-wrap items-center gap-6 px-4 py-3 bg-card border border-border rounded-lg">
      <div className="flex items-center gap-1.5">
        <StatusDot status="online" />
        <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">{stats.mode}</Badge>
      </div>

      <div className="h-4 w-px bg-border hidden sm:block" />
      <StatItem label="Total Trades" value={stats.totalTrades} />

      <div className="h-4 w-px bg-border hidden sm:block" />
      <StatItem label="Open Positions" value={stats.openPositions} />

      <div className="h-4 w-px bg-border hidden sm:block" />
      <StatItem label="Exposure" value={`$${stats.exposure.toFixed(2)}`} valueClass="text-primary" />

      <div className="h-4 w-px bg-border hidden sm:block" />
      <StatItem
        label="Realized P&L"
        value={`${pnlPositive ? '+' : ''}$${stats.totalPnl.toFixed(2)}`}
        valueClass={pnlPositive ? 'text-profit' : 'text-loss'}
      />

      <div className="h-4 w-px bg-border hidden sm:block" />
      <StatItem label="Agent Runs" value={stats.agentRunCount} />
    </div>
  );
}

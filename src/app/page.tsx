export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { DashboardStats } from '@/components/dashboard/stats';
import { AgentStatusCard } from '@/components/dashboard/agent-status';
import { RecentSignalsTable } from '@/components/dashboard/recent-signals';
import { EquityCurve } from '@/components/dashboard/equity-curve';
import { CalibrationChart } from '@/components/dashboard/calibration-chart';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>
      <Suspense fallback={<Skeleton className="h-24 w-full" />}>
        <DashboardStats />
      </Suspense>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          <AgentStatusCard />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-32 w-full" />}>
          <RecentSignalsTable />
        </Suspense>
        <EquityCurve />
        <CalibrationChart />
      </div>
    </div>
  );
}

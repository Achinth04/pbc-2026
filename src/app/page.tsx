export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { DashboardStats } from '@/components/dashboard/stats';
import { AgentStatusCard } from '@/components/dashboard/agent-status';
import { RecentSignalsTable } from '@/components/dashboard/recent-signals';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>
      <Suspense fallback={<p>Loading stats...</p>}>
        <DashboardStats />
      </Suspense>
      <div className="grid grid-cols-2 gap-6">
        <Suspense fallback={<p>Loading agent status...</p>}>
          <AgentStatusCard />
        </Suspense>
        <Suspense fallback={<p>Loading signals...</p>}>
          <RecentSignalsTable />
        </Suspense>
      </div>
    </div>
  );
}

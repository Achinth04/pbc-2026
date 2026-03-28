export const dynamic = 'force-dynamic';

import { DashboardStats } from '@/components/dashboard/stats';
import { AgentStatusCard } from '@/components/dashboard/agent-status';
import { RecentSignalsTable } from '@/components/dashboard/recent-signals';
import { EquityCurve } from '@/components/dashboard/equity-curve';
import { CalibrationChart } from '@/components/dashboard/calibration-chart';

export default function DashboardPage() {
  return (
    <div className="space-y-4">
      <DashboardStats />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3">
          <EquityCurve />
        </div>
        <div className="lg:col-span-2">
          <AgentStatusCard />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3">
          <RecentSignalsTable />
        </div>
        <div className="lg:col-span-2">
          <CalibrationChart />
        </div>
      </div>
    </div>
  );
}

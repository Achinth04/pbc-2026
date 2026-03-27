import { db } from '@/lib/db';
import { trades, positions, agentRuns } from '@/lib/schema';
import { eq, sum, count } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export async function DashboardStats() {
  const [tradeCount, positionData, runCount] = await Promise.all([
    db.select({ count: count() }).from(trades),
    db.select({ totalExposure: sum(positions.totalCost) }).from(positions),
    db.select({ count: count() }).from(agentRuns).where(eq(agentRuns.status, 'completed')),
  ]);

  const stats = [
    { label: 'Total Trades', value: tradeCount[0]?.count ?? 0 },
    { label: 'Total Exposure', value: `$${parseFloat(String(positionData[0]?.totalExposure ?? 0)).toFixed(2)}` },
    { label: 'Agent Runs', value: runCount[0]?.count ?? 0 },
  ];

  return (
    <div className="grid grid-cols-3 gap-4">
      {stats.map(stat => (
        <Card key={stat.label} className="bg-gray-900 border-gray-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-400">{stat.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stat.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

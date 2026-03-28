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
    { label: 'Total Trades', value: tradeCount[0]?.count ?? 0, color: 'text-blue-400' },
    { label: 'Total Exposure', value: `$${parseFloat(String(positionData[0]?.totalExposure ?? 0)).toFixed(2)}`, color: 'text-emerald-400' },
    { label: 'Agent Runs', value: runCount[0]?.count ?? 0, color: 'text-violet-400' },
  ];

  return (
    <div className="grid grid-cols-3 gap-4">
      {stats.map(stat => (
        <Card key={stat.label} className="bg-card border-border">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {stat.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

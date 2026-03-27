import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { agentRuns, agentConfig } from '@/lib/schema';
import { desc, eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET() {
  const [latestRun, config] = await Promise.all([
    db.query.agentRuns.findFirst({ orderBy: [desc(agentRuns.startedAt)] }),
    db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') }),
  ]);
  return NextResponse.json({ latestRun, config });
}

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { agentRuns } from '@/lib/schema';
import { desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') ?? '20');

  const rows = await db.query.agentRuns.findMany({
    orderBy: [desc(agentRuns.startedAt)],
    limit,
  });

  return NextResponse.json(rows);
}

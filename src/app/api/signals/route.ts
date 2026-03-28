import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { tradeSignals } from '@/lib/schema';
import { desc, eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') ?? '50');
  const action = searchParams.get('action'); // 'TRADE' | 'SKIP'

  const rows = await db.query.tradeSignals.findMany({
    where: action ? eq(tradeSignals.action, action) : undefined,
    orderBy: [desc(tradeSignals.createdAt)],
    limit,
    with: {
      market: true,
    },
  });

  return NextResponse.json(rows, { headers: { 'Cache-Control': 'no-store' } });
}

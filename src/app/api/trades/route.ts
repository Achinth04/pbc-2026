import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { trades } from '@/lib/schema';
import { desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') ?? '50');

  const rows = await db.query.trades.findMany({
    orderBy: [desc(trades.createdAt)],
    limit,
  });

  return NextResponse.json(rows, { headers: { 'Cache-Control': 'no-store' } });
}

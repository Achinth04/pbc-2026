import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { markets } from '@/lib/schema';
import { eq, desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const source = searchParams.get('source'); // 'gemini' | 'polymarket' | null (all)
  const limit = parseInt(searchParams.get('limit') ?? '500');

  const rows = await db.query.markets.findMany({
    where: source ? eq(markets.source, source) : undefined,
    orderBy: [desc(markets.updatedAt)],
    limit,
  });

  return NextResponse.json(rows);
}

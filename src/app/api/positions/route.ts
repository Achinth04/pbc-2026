import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rows = await db.query.positions.findMany({
    with: { market: true }, // Join market question for display
  });
  return NextResponse.json(rows);
}

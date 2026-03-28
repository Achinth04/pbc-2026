import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { agentConfig } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  try {
    const config = await db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') });
    return NextResponse.json({
      status: 'ok',
      database: 'connected',
      agentMode: config?.mode ?? 'unknown',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json({ status: 'error', error: String(err) }, { status: 500 });
  }
}

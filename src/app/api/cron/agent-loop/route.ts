import { NextResponse } from 'next/server';
import { runAgentCycle } from '@/lib/agent/core';

export const maxDuration = 500; // ~8 minute timeout — pipeline takes 5min+ after optimization

export async function POST(request: Request) {
  // Verify Vercel cron secret to prevent unauthorized triggers
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await runAgentCycle();
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Agent loop failed:', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { runAgentCycle } from '@/lib/agent/core';

export const maxDuration = 500;

export async function POST() {
  try {
    const result = await runAgentCycle();
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

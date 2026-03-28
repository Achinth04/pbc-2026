import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { agentConfig } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

export async function GET() {
  const config = await db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') });
  return NextResponse.json(config ?? {});
}

const ConfigSchema = z.object({
  mode: z.enum(['paper', 'live']).optional(),
  minEdge: z.number().min(0).max(1).optional(),
  maxBetSize: z.number().min(1).max(500).optional(),
  bankroll: z.number().min(0).optional(),
  maxExposurePct: z.number().min(0).max(1).optional(),
  maxPositions: z.number().min(1).max(100).optional(),
});

export async function PATCH(request: Request) {
  const body = await request.json();
  const parsed = ConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await db.update(agentConfig)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(agentConfig.id, 'default'));

  return NextResponse.json({ success: true });
}

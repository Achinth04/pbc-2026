export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { tradeSignals } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  const signals = await db.query.tradeSignals.findMany({
    where: eq(tradeSignals.action, 'TRADE'),
    with: { market: true },
    limit: 200,
  });

  const resolvedSignals = signals.filter(
    (s) => s.market?.resolved && s.market?.resolvedValue !== null,
  );

  if (resolvedSignals.length === 0) {
    return NextResponse.json({ message: 'No resolved markets yet', calibration: [] });
  }

  // Bucket probabilities into 10 bins (0-10%, 10-20%, etc.)
  const bins = Array.from({ length: 10 }, (_, i) => ({
    label: `${i * 10}-${i * 10 + 10}%`,
    midpoint: (i * 10 + 5) / 100,
    predicted: [] as number[],
    actual: [] as number[],
  }));

  for (const signal of resolvedSignals) {
    const binIdx = Math.min(Math.floor(signal.aiProbability * 10), 9);
    bins[binIdx].predicted.push(signal.aiProbability);
    bins[binIdx].actual.push(signal.market!.resolvedValue!);
  }

  const calibration = bins
    .filter((b) => b.predicted.length > 0)
    .map((b) => ({
      label: b.label,
      predicted: b.midpoint,
      actual: b.actual.reduce((s, v) => s + v, 0) / b.actual.length,
      count: b.predicted.length,
    }));

  const brierDetails = resolvedSignals.map(s => ({
    aiProb: s.aiProbability,
    resolved: s.market!.resolvedValue!,
    diff2: +((s.aiProbability - s.market!.resolvedValue!) ** 2).toFixed(4),
    bin: Math.min(Math.floor(s.aiProbability * 10), 9),
  }));

  const brier =
    resolvedSignals.reduce((sum, s) => {
      const diff = s.aiProbability - s.market!.resolvedValue!;
      return sum + diff * diff;
    }, 0) / resolvedSignals.length;

  return NextResponse.json({
    calibration,
    brierScore: brier.toFixed(4),
    totalResolved: resolvedSignals.length,
    _debug: brierDetails,
  });
}

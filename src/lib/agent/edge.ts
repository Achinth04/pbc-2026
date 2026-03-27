import { db } from '@/lib/db';
import { agentConfig } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export interface EdgeInput {
  aiProbability: number;       // 0.0 - 1.0, from Gemini AI
  marketProbability: number;   // 0.0 - 1.0, current market mid price
  confidence: number;          // 0.0 - 1.0, AI self-assessed confidence
}

export interface EdgeResult {
  pAdjusted: number;      // Confidence-weighted probability
  edge: number;           // p_adjusted - p_market (for the favorable direction)
  kellyFraction: number;  // Optimal bet fraction f* = (q - p) / (1 - p)
  recommendedBet: number; // Actual dollar amount after risk guards
  direction: 'YES' | 'NO';
  action: 'buy' | 'skip' | 'blocked';
  blockReason?: string;
}

// Core formula: confidence-weighted probability blending
// p_adjusted = p_ai × confidence + p_market × (1 - confidence)
export function calculateAdjustedProb(input: EdgeInput): number {
  return input.aiProbability * input.confidence + input.marketProbability * (1 - input.confidence);
}

// Kelly criterion for a binary market:
// f* = (q - p) / (1 - p)
// where q = estimated probability, p = market price
// Returns 0 if Kelly is negative (no edge).
export function calculateKelly(pAdjusted: number, pMarket: number): number {
  if (pMarket >= 1) return 0;
  return Math.max(0, (pAdjusted - pMarket) / (1 - pMarket));
}

export async function scoreEdge(input: EdgeInput, bankroll: number): Promise<EdgeResult> {
  // Load risk guard config from database
  const config = await db.query.agentConfig.findFirst({ where: eq(agentConfig.id, 'default') });
  const minEdge = config?.minEdge ?? 0.05;
  const minConfidence = config?.minConfidence ?? 0.4;
  const maxBet = config?.maxBetSize ?? 50;
  const minBet = config?.minBetSize ?? 5;
  const kellyMult = config?.kellyMultiplier ?? 0.5;

  const pAdjusted = calculateAdjustedProb(input);
  const direction: 'YES' | 'NO' = pAdjusted > input.marketProbability ? 'YES' : 'NO';

  // Normalize so we always compute edge for the favorable direction
  const pFinal = direction === 'YES' ? pAdjusted : 1 - pAdjusted;
  const pMarket = direction === 'YES' ? input.marketProbability : 1 - input.marketProbability;
  const edge = pFinal - pMarket;

  const kellyFraction = calculateKelly(pFinal, pMarket);
  const halfKelly = kellyFraction * kellyMult;
  const rawBet = bankroll * halfKelly;

  // Risk guards
  if (input.confidence < minConfidence) {
    return { pAdjusted, edge, kellyFraction, recommendedBet: 0, direction, action: 'blocked', blockReason: `confidence ${input.confidence.toFixed(2)} < min ${minConfidence}` };
  }
  if (edge < minEdge) {
    return { pAdjusted, edge, kellyFraction, recommendedBet: 0, direction, action: 'skip', blockReason: `edge ${edge.toFixed(3)} < min ${minEdge}` };
  }
  if (kellyFraction <= 0) {
    return { pAdjusted, edge, kellyFraction, recommendedBet: 0, direction, action: 'blocked', blockReason: 'negative Kelly' };
  }

  const recommendedBet = Math.min(maxBet, Math.max(minBet, rawBet));

  return { pAdjusted, edge, kellyFraction, recommendedBet, direction, action: 'buy' };
}

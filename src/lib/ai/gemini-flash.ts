import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

// PROMPT 1: Match news articles to relevant markets
export async function matchNewsToMarkets(params: {
  newsHeadlines: string[];   // Array of headline strings
  marketQuestions: string[]; // Array of market question strings
}): Promise<Array<{ newsIndex: number; marketIndex: number; relevanceScore: number; reasoning: string }>> {
  const prompt = `You are an expert at identifying which news events are relevant to prediction market questions.

NEWS HEADLINES:
${params.newsHeadlines.map((h, i) => `${i}. ${h}`).join('\n')}

MARKET QUESTIONS:
${params.marketQuestions.map((q, i) => `${i}. ${q}`).join('\n')}

For each relevant news-market pair, return a JSON array of matches. Only include pairs with relevance > 0.3.
Response format (JSON only, no markdown):
[{"newsIndex": 0, "marketIndex": 2, "relevanceScore": 0.85, "reasoning": "..."}]`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  const jsonText = text.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
  return JSON.parse(jsonText);
}

// PROMPT 2: Estimate probability for a specific market given news context
export async function estimateProbability(params: {
  marketQuestion: string;
  currentMarketProb: number;  // 0.0 - 1.0
  relevantNews: string[];
  marketEndDate: string;
}): Promise<{ probability: number; confidence: number; reasoning: string }> {
  const prompt = `You are a calibrated forecaster analyzing a prediction market.

MARKET: ${params.marketQuestion}
CURRENT MARKET PRICE: ${(params.currentMarketProb * 100).toFixed(1)}% (implied probability)
MARKET END DATE: ${params.marketEndDate}

RELEVANT NEWS:
${params.relevantNews.map((n, i) => `${i + 1}. ${n}`).join('\n')}

Based on the news and your knowledge, estimate the probability this market resolves YES.
Consider: how much does this news change the prior? How reliable are these sources?

Response format (JSON only, no markdown):
{"probability": 0.72, "confidence": 0.65, "reasoning": "..."}

Where probability is 0.0-1.0 and confidence is 0.0-1.0 (how certain you are in your estimate).`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  const jsonText = text.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
  return JSON.parse(jsonText);
}

// PROMPT 3: Generate narrative summary for backtest report
export async function generateBacktestNarrative(params: {
  marketQuestion: string;
  newsHeadline: string;
  aiProbability: number;
  marketProbability: number;
  edge: number;
  betSize: number;
  outcome?: string;
}): Promise<string> {
  const prompt = `Write a 2-3 sentence trading journal entry explaining this prediction market trade decision.

Market: ${params.marketQuestion}
News trigger: ${params.newsHeadline}
AI probability estimate: ${(params.aiProbability * 100).toFixed(1)}%
Market implied probability: ${(params.marketProbability * 100).toFixed(1)}%
Edge: ${(params.edge * 100).toFixed(1)}%
Bet size: $${params.betSize.toFixed(2)}
${params.outcome ? `Outcome: ${params.outcome}` : ''}

Write in active voice, first person. Focus on the reasoning behind the edge.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

import { NextResponse } from 'next/server';
import { fetchGeminiOrderbook, fetchGeminiTicker } from '@/lib/markets/gemini';

export const revalidate = 60;

export async function GET(
  _request: Request,
  { params }: { params: { symbol: string } },
) {
  const { symbol } = params;

  try {
    const [book, ticker] = await Promise.all([
      fetchGeminiOrderbook(symbol),
      fetchGeminiTicker(symbol),
    ]);

    return NextResponse.json({ book, ticker });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Gemini book proxy error (${symbol}):`, message);
    return NextResponse.json(
      { error: 'Gemini API unavailable', details: message },
      { status: 503 },
    );
  }
}

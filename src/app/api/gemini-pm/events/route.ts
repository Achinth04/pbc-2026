import { NextResponse } from 'next/server';
import {
  fetchGeminiEvents,
  fetchNewlyListed,
  fetchRecentlySettled,
} from '@/lib/markets/gemini';

export const revalidate = 60;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type'); // 'active' | 'new' | 'settled'

  try {
    if (type === 'new') {
      const data = await fetchNewlyListed();
      return NextResponse.json(data);
    }

    if (type === 'settled') {
      const data = await fetchRecentlySettled();
      return NextResponse.json(data);
    }

    // default / 'active'
    const data = await fetchGeminiEvents(
      type === 'active' ? { status: ['active'] } : undefined,
    );
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Gemini events proxy error:', message);
    return NextResponse.json(
      { error: 'Gemini API unavailable', details: message },
      { status: 503 },
    );
  }
}

import { NextResponse } from 'next/server';
import { fetchNewlyListed, fetchRecentlySettled } from '@/lib/markets/gemini';

export const revalidate = 60;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') ?? 'new'; // 'new' | 'settled'

  try {
    const data = type === 'settled'
      ? await fetchRecentlySettled()
      : await fetchNewlyListed();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json([], { status: 503 });
  }
}

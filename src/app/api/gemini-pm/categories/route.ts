import { NextResponse } from 'next/server';
import { fetchCategories } from '@/lib/markets/gemini';

export const revalidate = 300;

export async function GET() {
  try {
    const data = await fetchCategories();
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Gemini categories proxy error:', message);
    return NextResponse.json(
      { categories: [], error: 'Gemini API unavailable', details: message },
      { status: 503 },
    );
  }
}

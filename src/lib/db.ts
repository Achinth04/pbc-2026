import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import { env } from './env';

// Retry wrapper to handle Neon compute cold-start (free tier suspends after inactivity)
async function fetchWithRetry(url: RequestInfo, init?: RequestInit): Promise<Response> {
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fetch(url, init);
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      const delay = attempt * 2000; // 2s, 4s, 6s
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error('unreachable');
}

neonConfig.fetchFunction = fetchWithRetry;

const sql = neon(env.DATABASE_URL);
export const db = drizzle(sql, { schema });
export type DB = typeof db;

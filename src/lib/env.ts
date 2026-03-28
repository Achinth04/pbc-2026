function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string, fallback: string = ''): string {
  return process.env[name] ?? fallback;
}

export const env = {
  DATABASE_URL: requireEnv('DATABASE_URL'),
  GEMINI_API_KEY: requireEnv('GEMINI_API_KEY'),
  NEWSAPI_KEY: requireEnv('NEWSAPI_KEY'),
  CRON_SECRET: requireEnv('CRON_SECRET'),
  POLYMARKET_PRIVATE_KEY: optionalEnv('POLYMARKET_PRIVATE_KEY'),
} as const;

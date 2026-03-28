import axios from 'axios';
import { env } from '@/lib/env';

const BASE = 'https://newsapi.org/v2';

export interface NewsArticle {
  title: string;
  description: string | null;
  content: string | null;
  url: string;
  source: { name: string };
  publishedAt: string;
}

export interface NewsApiResponse {
  articles: NewsArticle[];
  totalResults: number;
}

export async function fetchTopHeadlines(params: {
  category?: string;
  q?: string;
  pageSize?: number;
} = {}): Promise<NewsArticle[]> {
  const res = await axios.get<NewsApiResponse>(`${BASE}/top-headlines`, {
    params: {
      apiKey: env.NEWSAPI_KEY,
      country: 'us',
      pageSize: 20,
      ...params,
    },
  });
  return res.data.articles;
}

export async function fetchEverything(params: {
  q: string;
  from?: string;     // ISO date string
  sortBy?: string;
  pageSize?: number;
} = { q: 'prediction market' }): Promise<NewsArticle[]> {
  const res = await axios.get<NewsApiResponse>(`${BASE}/everything`, {
    params: {
      apiKey: env.NEWSAPI_KEY,
      pageSize: 20,
      sortBy: 'publishedAt',
      ...params,
    },
  });
  return res.data.articles;
}

// Categories to fetch on each agent run
export const NEWS_CATEGORIES = ['business', 'science', 'technology', 'politics', 'health', 'sports', 'entertainment'];

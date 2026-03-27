import { createHash } from 'crypto';
import { db } from '@/lib/db';
import { newsArticles } from '@/lib/schema';
import { fetchTopHeadlines, NEWS_CATEGORIES } from '@/lib/news/newsapi';
import { fetchAllRssFeeds } from '@/lib/news/rss';

export interface RawArticle {
  title: string;
  description: string | null;
  content: string | null;
  url: string;
  source: string;
  publishedAt: string;
}

export function makeArticleId(url: string): string {
  return createHash('md5').update(url).digest('hex');
}

function stripHtml(text: string | null): string | null {
  if (!text) return null;
  const stripped = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return stripped || null;
}

export async function ingestNews(): Promise<number> {
  const articles: RawArticle[] = [];

  // Fetch all categories from NewsAPI
  for (const category of NEWS_CATEGORIES) {
    try {
      const results = await fetchTopHeadlines({ category, pageSize: 10 });
      for (const a of results) {
        articles.push({
          title: a.title,
          description: a.description,
          content: a.content,
          url: a.url,
          source: 'newsapi',
          publishedAt: a.publishedAt,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`NewsAPI fetch failed for category "${category}": ${msg}`);
    }
  }

  // Fetch all RSS feeds
  const rssArticles = await fetchAllRssFeeds();
  for (const a of rssArticles) {
    articles.push({
      title: a.title,
      description: a.description,
      content: a.content,
      url: a.url,
      source: a.source,
      publishedAt: a.publishedAt,
    });
  }

  // Filter valid articles and save with dedup via onConflictDoNothing
  const valid = articles.filter(a => a.url && a.title);
  let saved = 0;

  for (const article of valid) {
    try {
      const inserted = await db
        .insert(newsArticles)
        .values({
          id: makeArticleId(article.url),
          title: article.title,
          description: stripHtml(article.description),
          content: stripHtml(article.content),
          url: article.url,
          source: article.source,
          publishedAt: new Date(article.publishedAt),
        })
        .onConflictDoNothing()
        .returning({ id: newsArticles.id });
      if (inserted.length > 0) saved++;
    } catch (err) {
      console.error(`Failed to save article "${article.url}":`, err);
    }
  }

  return saved;
}

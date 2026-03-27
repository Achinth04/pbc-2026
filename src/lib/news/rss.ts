import Parser from 'rss-parser';

const parser = new Parser();

export const RSS_FEEDS = [
  { name: 'rss-bbc',     url: 'http://feeds.bbci.co.uk/news/rss.xml' },
  // feeds.reuters.com shut down in 2020 — using Google News RSS proxy instead
  { name: 'rss-reuters', url: 'https://news.google.com/rss/search?q=when:24h+allinurl:reuters.com&ceid=US:en&hl=en-US&gl=US' },
  // feeds.apnews.com is dead — using Google News RSS proxy instead
  { name: 'rss-ap',      url: 'https://news.google.com/rss/search?q=when:24h+allinurl:apnews.com&ceid=US:en&hl=en-US&gl=US' },
] as const;

export interface RssArticle {
  title: string;
  description: string | null;
  content: string | null;
  url: string;
  source: string;          // feed name: 'rss-bbc' | 'rss-reuters' | 'rss-ap'
  publishedAt: string;     // ISO date string
}

export async function fetchRssFeed(feed: typeof RSS_FEEDS[number]): Promise<RssArticle[]> {
  try {
    const feedData = await parser.parseURL(feed.url);
    return (feedData.items || []).map(item => ({
      title: item.title || '',
      description: item.summary || item.contentSnippet || null,
      content: item.content || null,
      url: item.link || '',
      source: feed.name,
      publishedAt: item.pubDate || new Date().toISOString(),
    }));
  } catch (err) {
    console.error(`RSS fetch failed for ${feed.name}:`, err);
    return [];
  }
}

export async function fetchAllRssFeeds(): Promise<RssArticle[]> {
  const results = await Promise.allSettled(RSS_FEEDS.map(fetchRssFeed));
  return results
    .filter((r): r is PromiseFulfilledResult<RssArticle[]> => r.status === 'fulfilled')
    .flatMap(r => r.value);
}

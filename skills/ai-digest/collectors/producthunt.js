// Product Hunt — today's launches. Like GitHub trending, these are "what's hot
// today", so they're flagged trending (not filtered by a strict publish window).
// PH is JS-rendered and bot-walled, so we prefer the RSS feed read through the
// logged-in browser (CDP), falling back to plain fetch. If you have a PH API
// token, the GraphQL route gives vote counts; RSS gives title+tagline+link,
// which is plenty for the writer.
import { parseFeed } from './rss.js';
import { browserFetch, isReachable } from '../lib/cdp.js';
import { fetchText, clip, matchesKeywords, toEpochMs, withinHours, log } from '../lib/util.js';

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  const keywords = g.keywords || [];
  // PH launches are dated today; use a generous window so a weekly run still works
  const hours = Math.max(g.output?.recencyHours || 36, 36);
  const cdpUp = await isReachable();
  const out = [];

  const feeds = cfg.feeds || [
    { name: 'Product Hunt — AI', url: 'https://www.producthunt.com/feed?category=artificial-intelligence' },
    { name: 'Product Hunt — Today', url: 'https://www.producthunt.com/feed' },
  ];

  for (const feed of feeds) {
    let xml = null;
    try {
      xml = cdpUp
        ? await browserFetch(feed.url, 'https://www.producthunt.com', { label: feed.name })
        : await fetchText(feed.url);
    } catch (e) {
      log(`Product Hunt ${feed.name} failed:`, e.message);
      continue;
    }
    let entries = [];
    try { entries = parseFeed(xml); }
    catch (e) { log(`Product Hunt ${feed.name} parse error:`, e.message); continue; }

    for (const en of entries.slice(0, cfg.maxPerFeed || 30)) {
      const blob = `${en.title} ${en.summary || ''}`;
      // keep AI-relevant; the AI category feed is already filtered, the Today feed is not
      if (keywords.length && !matchesKeywords(blob, keywords) && /Today/i.test(feed.name)) continue;
      if (!withinHours(en.publishedMs, hours)) continue;
      out.push({
        source: 'Product Hunt',
        type: 'launch',
        title: en.title,
        url: en.url,
        summary: clip(en.summary, 280),
        author: en.author,
        publishedMs: en.publishedMs || toEpochMs(new Date().toISOString()),
        trending: true,
      });
    }
  }

  // de-dup by url/title
  const seen = new Set();
  return out
    .filter((x) => (seen.has(x.url) ? false : seen.add(x.url)))
    .slice(0, cfg.maxPerSource || g.output?.maxItemsPerSource || 20);
}

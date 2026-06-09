// Hacker News. Plain HTTP only (no browser needed). Algolia front_page is the
// primary feed; we also pull keyword search hits from the last day. Filtered to
// AI/dev relevance and ranked by points.
import { fetchJson, matchesKeywords, clip, toEpochMs, log } from '../lib/util.js';

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  const keywords = cfg.keywords || g.keywords || [];
  const items = [];

  // 1) front page — these are "hot now", not necessarily posted today
  try {
    const fp = await fetchJson('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=100');
    for (const h of fp.hits || []) items.push(mapHit(h, true));
  } catch (e) {
    log('HN front_page failed:', e.message);
  }

  // 2) keyword search over the global window (story tag), a few top keywords.
  // front_page above is "today"; this date-ranged search is what makes a weekly
  // report actually reach back a week.
  const windowH = g.output?.recencyHours || 48;
  const since = Math.floor((Date.now() - windowH * 3600 * 1000) / 1000);
  const probes = (keywords.slice(0, 8)).map((k) => k);
  for (const k of probes) {
    try {
      const u = `https://hn.algolia.com/api/v1/search_by_date?tags=story&numericFilters=created_at_i>${since},points>20&query=${encodeURIComponent(k)}&hitsPerPage=20`;
      const r = await fetchJson(u);
      for (const h of r.hits || []) items.push(mapHit(h));
    } catch (e) {
      log(`HN search "${k}" failed:`, e.message);
    }
  }

  const filtered = items
    .filter((it) => matchesKeywords(`${it.title} ${it.summary}`, keywords))
    .sort((a, b) => (b.points || 0) - (a.points || 0));

  return filtered.slice(0, cfg.maxPerSource || g.output?.maxItemsPerSource || 20);
}

function mapHit(h, trending = false) {
  const id = h.objectID;
  return {
    source: 'Hacker News',
    type: 'community-discussion',
    title: h.title || h.story_title || '',
    url: h.url || `https://news.ycombinator.com/item?id=${id}`,
    discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
    summary: clip(h.story_text || h.comment_text || '', 280),
    points: h.points || 0,
    comments: h.num_comments || 0,
    author: h.author,
    publishedMs: toEpochMs(h.created_at_i || h.created_at),
    trending,
  };
}

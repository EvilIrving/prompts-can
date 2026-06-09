// Reddit. The public .json endpoints are heavily rate-limited / 403'd for
// anonymous server requests, so we read them through the logged-in browser
// (CDP) where they carry session and pass the bot wall. Falls back to plain
// fetch if Chrome :9222 is down. Each subreddit's hot/top-of-day, filtered to
// AI/dev relevance and recency, ranked by score.
import { browserFetch, isReachable } from '../lib/cdp.js';
import { fetchJson, toEpochMs, withinHours, clip, matchesKeywords, redditTopWindow, log } from '../lib/util.js';

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  const keywords = g.keywords || [];
  const hours = g.output?.recencyHours || 36;
  const limit = cfg.limit || 40;
  const sort = cfg.sort || 'hot'; // hot | top | new
  // "top" window auto-follows the report span: daily→day, weekly→week, etc.
  const tParam = sort === 'top' ? `&t=${cfg.topWindow || redditTopWindow(hours)}` : '';
  const cdpUp = await isReachable();
  const out = [];

  for (const sub of cfg.subreddits || []) {
    const url = `https://www.reddit.com/r/${sub}/${sort}.json?limit=${limit}${tParam}`;
    let data = null;
    try {
      if (cdpUp) {
        const txt = await browserFetch(url, 'https://www.reddit.com', {
          label: `Reddit · r/${sub}`, pauseOnChallenge: g.output?.pauseForVerification !== false,
        });
        data = JSON.parse(txt);
      } else {
        data = await fetchJson(url);
      }
    } catch (e) {
      log(`Reddit r/${sub} failed:`, e.message);
      continue;
    }
    const posts = data?.data?.children || [];
    for (const p of posts) {
      const d = p.data || {};
      if (d.stickied || d.pinned) continue;
      const published = toEpochMs(d.created_utc);
      if (!withinHours(published, hours)) continue;
      const blob = `${d.title} ${d.selftext || ''}`;
      const onTopic = matchesKeywords(blob, keywords);
      out.push({
        source: `Reddit · r/${sub}`,
        type: 'community-discussion',
        title: d.title,
        url: d.url_overridden_by_dest || `https://www.reddit.com${d.permalink}`,
        discussionUrl: `https://www.reddit.com${d.permalink}`,
        summary: clip(d.selftext, 300),
        points: d.score || 0,
        comments: d.num_comments || 0,
        author: d.author ? `u/${d.author}` : undefined,
        flair: d.link_flair_text || undefined,
        publishedMs: published,
        trending: sort !== 'new', // hot/top = popular now
        onTopic,
      });
    }
  }

  // prefer on-topic, then score; cap
  out.sort((a, b) => (b.onTopic - a.onTopic) || ((b.points || 0) - (a.points || 0)));
  const filtered = keywords.length ? out.filter((x) => x.onTopic) : out;
  return (filtered.length ? filtered : out).slice(0, cfg.maxPerSource || g.output?.maxItemsPerSource || 25);
}

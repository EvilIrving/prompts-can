// V2EX. The hot API is the cleanest source but is easily blocked by direct
// fetch; we read it through the logged-in browser (CDP) so it carries session
// and passes the anti-scrape layer. Falls back to plain fetch if CDP is down.
import { browserFetch, isReachable } from '../lib/cdp.js';
import { fetchJson, toEpochMs, clip, matchesKeywords, log } from '../lib/util.js';

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  const keywords = g.keywords || [];
  const out = [];
  const cdpUp = await isReachable();

  for (const ep of cfg.endpoints || ['https://www.v2ex.com/api/topics/hot.json']) {
    let topics = null;
    try {
      if (cdpUp) {
        const txt = await browserFetch(ep, 'https://www.v2ex.com', {
          label: 'V2EX', pauseOnChallenge: g.output?.pauseForVerification !== false,
        });
        topics = JSON.parse(txt);
      } else {
        topics = await fetchJson(ep);
      }
    } catch (e) {
      log('V2EX endpoint failed:', e.message);
      continue;
    }
    for (const t of topics || []) {
      const node = t.node?.name || '';
      if ((cfg.dropPromoNodes || []).includes(node)) continue;
      const blob = `${t.title} ${t.content || ''}`;
      out.push({
        source: 'V2EX',
        type: 'community-discussion',
        title: t.title,
        url: t.url || `https://www.v2ex.com/t/${t.id}`,
        summary: clip(t.content, 240),
        points: t.replies || 0,
        author: t.member?.username,
        publishedMs: toEpochMs(t.last_modified || t.created),
        onTopic: matchesKeywords(blob, keywords),
      });
    }
  }
  // prefer on-topic, then by replies
  out.sort((a, b) => (b.onTopic - a.onTopic) || ((b.points || 0) - (a.points || 0)));
  return out.slice(0, cfg.max || 12);
}

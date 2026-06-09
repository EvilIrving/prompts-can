// JS-rendered listing pages with no good RSS (Anthropic News, Mistral, Meta AI,
// Cursor changelog, benchmarks...). We render via CDP, harvest the headline
// links, and keep ones that look on-topic. Dates are usually absent here, so the
// writer treats these as "what's currently featured" rather than strict 24h.
import { scrollAndExtract, isReachable } from '../lib/cdp.js';
import { matchesKeywords, clip, normUrl, log } from '../lib/util.js';

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  if (!(await isReachable())) {
    log('web collector skipped: Chrome :9222 not reachable');
    return [];
  }
  const keywords = g.keywords || [];
  const maxLinks = cfg.maxLinksPerPage || 25;
  const out = [];

  for (const page of cfg.pages || []) {
    try {
      const { links, text } = await scrollAndExtract(page.url, {
        scrolls: 3, waitMsAfterNavigation: 3500, waitMsAfterScroll: 1200,
        label: page.name, pauseOnChallenge: g.output?.pauseForVerification !== false,
      });
      const origin = new URL(page.url).origin;
      const cand = (links || [])
        .filter((l) => l.text && l.text.length > 18)
        .filter((l) => sameSiteArticle(l.href, origin, page.url))
        .map((l) => ({
          source: page.name,
          type: page.type || 'official-release',
          title: l.text.replace(/\s+/g, ' ').trim(),
          url: normUrl(l.href),
          summary: '',
          publishedMs: null,
        }));
      // keep relevant + de-dup within page; cap
      const seen = new Set();
      const kept = [];
      for (const c of cand) {
        if (seen.has(c.url)) continue;
        seen.add(c.url);
        if (keywords.length && !matchesKeywords(c.title, keywords) && page.type !== 'official-release' && page.type !== 'benchmark') continue;
        kept.push(c);
        if (kept.length >= maxLinks) break;
      }
      // attach a small page-level snapshot so the writer has context for date-less pages
      if (kept.length) kept[0].pageSnapshot = clip(text, 500);
      out.push(...kept);
    } catch (e) {
      log(`web ${page.name} failed:`, e.message);
    }
  }
  return out;
}

function sameSiteArticle(href, origin, listUrl) {
  try {
    const u = new URL(href);
    if (u.origin !== origin) return false;
    if (u.pathname === '/' || u.pathname === new URL(listUrl).pathname) return false;
    if (/(login|signin|privacy|terms|careers|cookie|contact)/i.test(u.pathname)) return false;
    return u.pathname.split('/').filter(Boolean).length >= 1;
  } catch {
    return false;
  }
}

// X / Twitter via the logged-in browser (CDP, user-assisted). We open each
// saved list / following feed, scroll, and read the rendered timeline. We NEVER
// fabricate tweets — if nothing loads (logged out, rate-limited), we record the
// gap and move on. Log in once in the chrome-launch.js window beforehand.
import { scrollAndExtract, isReachable } from '../lib/cdp.js';
import { toEpochMs, withinHours, clip, log } from '../lib/util.js';

// runs in page context
function extractTweets() {
  const arts = Array.from(document.querySelectorAll('article[data-testid="tweet"], article[role="article"]'));
  const seen = new Set();
  const rows = [];
  for (const a of arts) {
    const textEl = a.querySelector('[data-testid="tweetText"]');
    const text = textEl ? textEl.innerText : '';
    if (!text || text.length < 8) continue;
    const timeEl = a.querySelector('time');
    const datetime = timeEl ? timeEl.getAttribute('datetime') : null;
    const permalink = timeEl && timeEl.closest('a') ? timeEl.closest('a').href : null;
    // author handle from the status link
    let handle = null;
    if (permalink) { const m = permalink.match(/(?:twitter|x)\.com\/([^/]+)\/status/); if (m) handle = '@' + m[1]; }
    const key = permalink || text.slice(0, 60);
    if (seen.has(key)) continue;
    seen.add(key);
    // rough engagement (aria-labels vary by locale; best-effort)
    const metrics = a.querySelector('[role="group"]') ? a.querySelector('[role="group"]').getAttribute('aria-label') : '';
    rows.push({ text, datetime, permalink, handle, metrics });
  }
  return rows;
}

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  if (!(await isReachable())) {
    log('X collector skipped: Chrome :9222 not reachable');
    return [{ source: 'X / Twitter', type: 'gap', title: 'X not captured', summary: 'Chrome :9222 was not reachable; X timeline not read.', url: null, publishedMs: null, gap: true }];
  }
  const hours = g.output?.recencyHours || 36;
  const out = [];
  const sources = [...(cfg.lists || []), ...(cfg.searches || []).map((s) => ({ name: `Search ${s}`, url: `https://x.com/search?q=${encodeURIComponent(s)}&f=live` }))];

  for (const src of sources) {
    try {
      const rows = await scrollAndExtract(src.url, {
        scrolls: cfg.scrollsPerSource || 8,
        waitMsAfterNavigation: cfg.waitMsAfterNavigation || 4000,
        waitMsAfterScroll: cfg.waitMsAfterScroll || 1500,
        evalFn: extractTweets,
        label: `X · ${src.name}`,
        pauseOnChallenge: g.output?.pauseForVerification !== false,
      });
      let kept = 0;
      for (const r of rows || []) {
        const published = toEpochMs(r.datetime);
        if (!withinHours(published, hours)) continue;
        out.push({
          source: `X · ${src.name}`,
          type: 'social',
          title: clip(r.text, 120),
          text: clip(r.text, 600),
          url: r.permalink,
          author: r.handle,
          metrics: r.metrics,
          publishedMs: published,
        });
        kept++;
      }
      if (kept === 0) {
        out.push({ source: `X · ${src.name}`, type: 'gap', title: `No recent items from ${src.name}`, summary: 'Loaded but nothing within the time window (or login/rate-limit). Not fabricated.', url: src.url, gap: true, publishedMs: null });
      }
      log(`X ${src.name}: kept ${kept}`);
    } catch (e) {
      log(`X ${src.name} failed:`, e.message);
      out.push({ source: `X · ${src.name}`, type: 'gap', title: `X read failed: ${src.name}`, summary: e.message, url: src.url, gap: true, publishedMs: null });
    }
  }
  return out;
}

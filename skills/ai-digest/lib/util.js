// Shared helpers: logging, time windows, keyword matching, dedup, fetch with retry.

export const log = (...a) => console.error('[ai-digest]', ...a);

export function hoursAgo(h) {
  return Date.now() - h * 3600 * 1000;
}

// Accepts seconds or ms epoch, or ISO string. Returns ms epoch or null.
export function toEpochMs(v) {
  if (v == null) return null;
  if (typeof v === 'number') return v < 2e10 ? v * 1000 : v;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
}

export function withinHours(epochMs, hours) {
  if (epochMs == null) return true; // keep items with unknown date; rank handles them
  return epochMs >= hoursAgo(hours);
}

// Map a recency window (hours) to Reddit's "top" time filter.
export function redditTopWindow(hours) {
  if (hours <= 24) return 'day';
  if (hours <= 24 * 7) return 'week';
  if (hours <= 24 * 31) return 'month';
  if (hours <= 24 * 366) return 'year';
  return 'all';
}

export function matchesKeywords(text, keywords) {
  if (!keywords || keywords.length === 0) return true;
  const t = (text || '').toLowerCase();
  return keywords.some((k) => t.includes(k.toLowerCase()));
}

export function normUrl(u) {
  if (!u) return u;
  try {
    const x = new URL(u);
    x.hash = '';
    // strip common tracking params
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref', 'ref_src']
      .forEach((p) => x.searchParams.delete(p));
    return x.toString();
  } catch {
    return u;
  }
}

export function dedupe(items) {
  const seen = new Set();
  const out = [];
  for (const it of items) {
    const key = (it.url ? normUrl(it.url) : '') + '|' + (it.title || '').trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(it);
  }
  return out;
}

// fetch with timeout + retry + browser-like UA. Returns Response or throws.
export async function fetchWithRetry(url, opts = {}, { retries = 2, timeoutMs = 20000 } = {}) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...opts,
        signal: ctrl.signal,
        headers: {
          'user-agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          accept: 'application/json, text/xml, application/xml, text/html, */*',
          ...(opts.headers || {}),
        },
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return res;
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      if (i < retries) await sleep(800 * (i + 1));
    }
  }
  throw lastErr;
}

export async function fetchJson(url, opts) {
  const res = await fetchWithRetry(url, opts);
  return res.json();
}

export async function fetchText(url, opts) {
  const res = await fetchWithRetry(url, opts);
  return res.text();
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function clip(s, n = 600) {
  if (!s) return '';
  s = String(s).replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n) + '…' : s;
}

// settle an array of collector promises; never let one source kill the run
export async function settleAll(tasks) {
  const results = await Promise.allSettled(tasks.map((t) => t()));
  return results;
}

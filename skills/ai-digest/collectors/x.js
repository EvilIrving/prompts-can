// X / Twitter — primary: CDP Network GraphQL interception (structured tweet JSON);
// fallback: DOM scroll + extract. The GraphQL path captures tweet id, full text,
// author, metrics, entities, media, and quoted/retweeted tweets — far richer than
// DOM scraping. If GraphQL yields nothing (login wall, rate-limit, API change),
// we fall back to DOM and if that also fails, record an honest gap.
import { interceptResponses, scrollAndExtract, isReachable } from '../lib/cdp.js';
import { toEpochMs, withinHours, clip, log } from '../lib/util.js';

// ── GraphQL response parsing ──────────────────────────────────────────────

function walk(value, visit, seen = new Set()) {
  if (!value || typeof value !== 'object') return;
  if (seen.has(value)) return;
  seen.add(value);
  visit(value);
  if (Array.isArray(value)) {
    for (const item of value) walk(item, visit, seen);
  } else {
    for (const item of Object.values(value)) walk(item, visit, seen);
  }
}

function unwrapTweetUnion(obj) {
  if (!obj) return null;
  if (obj.__typename === 'Tweet') return obj.legacy ? obj : null;
  if (obj.__typename === 'TweetWithVisibilityResults') return obj.tweet?.legacy ? obj.tweet : null;
  if (obj.__typename === 'TweetTombstone') return null;
  if (obj.__typename === 'TweetUnavailable') return null;
  return null;
}

function screenNameFromTweet(tweet) {
  return tweet?.core?.user_results?.result?.core?.screen_name
    || tweet?.core?.user_results?.result?.legacy?.screen_name
    || '';
}

function nameFromTweet(tweet) {
  return tweet?.core?.user_results?.result?.core?.name
    || tweet?.core?.user_results?.result?.legacy?.name
    || '';
}

function extractFullText(tweet) {
  return tweet?.note_tweet?.note_tweet_results?.result?.text
    || tweet?.legacy?.full_text
    || '';
}

// X's date format: "Wed May 28 15:30:00 +0000 2025" — strip weekday then parse.
function parseTwitterDate(str) {
  if (!str) return null;
  const trimmed = str.replace(/^\w+\s+/, '');
  const d = new Date(trimmed);
  return Number.isNaN(+d) ? null : d.getTime();
}

function normalizeTweet(tweet, sourceName) {
  const id = tweet?.rest_id || tweet?.legacy?.id_str;
  const text = extractFullText(tweet).replace(/\s+/g, ' ').trim();
  if (!id || !text || text.length < 8) return null;
  const screenName = screenNameFromTweet(tweet);
  const url = screenName
    ? `https://x.com/${screenName}/status/${id}`
    : `https://x.com/i/web/status/${id}`;
  const createdAt = parseTwitterDate(tweet?.legacy?.created_at);

  // Quoted / retweeted tweet (for context, not as a separate item)
  const quotedRaw = tweet?.quoted_status_result?.result;
  const quoted = quotedRaw?.tweet || quotedRaw;
  const retweetedRaw = tweet?.legacy?.retweeted_status_result?.result;
  const retweeted = retweetedRaw?.tweet || retweetedRaw;

  return {
    source: `X · ${sourceName}`,
    type: 'social',
    title: clip(text, 120),
    text: clip(text, 600),
    url,
    author: `@${screenName}`,
    displayName: nameFromTweet(tweet),
    publishedMs: createdAt,
    points: tweet?.legacy?.favorite_count || 0,
    comments: tweet?.legacy?.reply_count || 0,
    _x_metrics: {
      favorites: tweet?.legacy?.favorite_count || 0,
      retweets: tweet?.legacy?.retweet_count || 0,
      replies: tweet?.legacy?.reply_count || 0,
      quotes: tweet?.legacy?.quote_count || 0,
      views: Number(tweet?.views?.count || 0) || 0,
    },
    _x_quoted: quoted?.legacy ? {
      author: screenNameFromTweet(quoted),
      text: clip(extractFullText(quoted), 280),
    } : null,
    _x_retweeted: retweeted?.legacy ? {
      author: screenNameFromTweet(retweeted),
      text: clip(extractFullText(retweeted), 280),
    } : null,
  };
}

function extractTweetsFromResponses(responses, sourceName) {
  const byId = new Map();
  for (const r of responses) {
    if (typeof r.body !== 'object') continue;
    walk(r.body, (obj) => {
      let tweet = unwrapTweetUnion(obj);
      if (!tweet && obj.tweet_results?.result) {
        tweet = unwrapTweetUnion(obj.tweet_results.result);
      }
      if (!tweet) return;
      const normalized = normalizeTweet(tweet, sourceName);
      if (normalized && !byId.has(normalized.url)) byId.set(normalized.url, normalized);
    });
  }
  return [...byId.values()];
}

// ── DOM extraction (fallback) ─────────────────────────────────────────────

function extractTweetsDOM() {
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
    let handle = null;
    if (permalink) {
      const m = permalink.match(/(?:twitter|x)\.com\/([^/]+)\/status/);
      if (m) handle = '@' + m[1];
    }
    const key = permalink || text.slice(0, 60);
    if (seen.has(key)) continue;
    seen.add(key);
    const metrics = a.querySelector('[role="group"]')
      ? a.querySelector('[role="group"]').getAttribute('aria-label')
      : '';
    rows.push({ text, datetime, permalink, handle, metrics });
  }
  return rows;
}

// ── URL helpers ───────────────────────────────────────────────────────────

function looksLikeLoginOrVerification(page) {
  const text = `${page?.title || ''}\n${page?.text || ''}`.toLowerCase();
  const url = String(page?.url || '').toLowerCase();
  return /\/login|\/i\/flow\/login|\/account\/access/.test(url)
    || /sign in to x|log in to x|verify you are human|human verification|unusual activity/i.test(text);
}

function isTimelineSource(source) {
  // Skip following/followers pages — they return user lists, not tweet timelines
  const url = String(source?.url || '');
  if (/\/(following|followers|verified_followers|subscribers|members)(\?|$|\/)/i.test(url)) return false;
  return true;
}

// ── Main collector ────────────────────────────────────────────────────────

const GRAPHQL_PATTERN = /\/graphql\/.*(Timeline|Search|List|TweetDetail|Home|UserTweets|Likes|Bookmarks)/i;

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  if (!(await isReachable())) {
    log('X collector skipped: Chrome :9222 not reachable');
    return [{
      source: 'X / Twitter', type: 'gap', title: 'X not captured',
      summary: 'Chrome :9222 was not reachable; X timeline not read.',
      url: null, publishedMs: null, gap: true,
    }];
  }

  const hours = g.output?.recencyHours || 36;
  const sources = [
    ...(cfg.lists || []),
    ...(cfg.searches || []).map((s) => ({
      name: `Search ${s}`,
      url: `https://x.com/search?q=${encodeURIComponent(s)}&f=live`,
    })),
  ].filter(isTimelineSource);

  const scrolls = cfg.scrollsPerSource || 8;
  const waitNav = cfg.waitMsAfterNavigation || 4000;
  const waitScroll = cfg.waitMsAfterScroll || 1500;
  const pause = g.output?.pauseForVerification !== false;
  const out = [];

  for (const src of sources) {
    try {
      // ── Primary: GraphQL interception ──
      const { responses, page } = await interceptResponses(src.url, {
        urlPattern: GRAPHQL_PATTERN,
        scrolls,
        waitMsAfterNavigation: waitNav,
        waitMsAfterScroll: waitScroll,
        pauseOnChallenge: pause,
        label: `X · ${src.name}`,
      });

      const graphqlHits = responses.filter((r) => r.body && typeof r.body === 'object').length;
      log(`X GraphQL ${src.name}: ${graphqlHits} responses intercepted`);

      let tweets = extractTweetsFromResponses(responses, src.name);

      // ── Fallback: DOM extraction if GraphQL yields nothing ──
      if (tweets.length === 0 && !looksLikeLoginOrVerification(page)) {
        log(`X ${src.name}: GraphQL empty, trying DOM fallback…`);
        try {
          const domRows = await scrollAndExtract(src.url, {
            scrolls,
            waitMsAfterNavigation: waitNav,
            waitMsAfterScroll: waitScroll,
            evalFn: extractTweetsDOM,
            label: `X DOM · ${src.name}`,
            pauseOnChallenge: pause,
          });
          for (const r of domRows || []) {
            const published = toEpochMs(r.datetime);
            if (!withinHours(published, hours)) continue;
            const item = {
              source: `X · ${src.name}`,
              type: 'social',
              title: clip(r.text, 120),
              text: clip(r.text, 600),
              url: r.permalink,
              author: r.handle,
              metrics: r.metrics,
              publishedMs: published,
              _x_method: 'dom-fallback',
            };
            // dedup within this source
            if (!out.some((o) => o.url === item.url)) tweets.push(item);
          }
          log(`X DOM ${src.name}: ${tweets.length} rows after dedup`);
        } catch (domErr) {
          log(`X DOM ${src.name} also failed:`, domErr.message);
        }
      }

      // ── Apply time window filter ──
      let kept = 0;
      for (const t of tweets) {
        if (withinHours(t.publishedMs, hours)) {
          out.push(t);
          kept++;
        }
      }

      // ── Gap reporting ──
      if (tweets.length === 0 && looksLikeLoginOrVerification(page)) {
        out.push({
          source: `X · ${src.name}`, type: 'gap',
          title: `X login/verification required: ${src.name}`,
          summary: 'Login wall or human verification detected. Re-run interactively to complete it.',
          url: src.url, gap: true, publishedMs: null,
        });
      } else if (kept === 0 && tweets.length > 0) {
        out.push({
          source: `X · ${src.name}`, type: 'gap',
          title: `No recent items from ${src.name}`,
          summary: `${tweets.length} tweets loaded but none within the ${hours}h window.`,
          url: src.url, gap: true, publishedMs: null,
        });
      } else if (tweets.length === 0 && !looksLikeLoginOrVerification(page)) {
        out.push({
          source: `X · ${src.name}`, type: 'gap',
          title: `X returned no data: ${src.name}`,
          summary: 'Page loaded but no tweets captured (GraphQL + DOM both empty). Possible API change or rate-limit.',
          url: src.url, gap: true, publishedMs: null,
        });
      }

      log(`X ${src.name}: kept ${kept}/${tweets.length} (method: ${responses.length > 0 && graphqlHits > 0 ? 'graphql' : 'dom'})`);
    } catch (e) {
      log(`X ${src.name} failed:`, e.message);
      out.push({
        source: `X · ${src.name}`, type: 'gap',
        title: `X read failed: ${src.name}`,
        summary: e.message, url: src.url, gap: true, publishedMs: null,
      });
    }
  }
  return out;
}

// Enrichment pass: actually OPEN the top-ranked links and read the article body,
// so the writer works from real content instead of only titles + RSS snippets.
//
// We don't open everything (too slow, too many verification prompts). By default
// we enrich the highest-value, link-bearing items (official posts, research,
// agent-tooling, releases, launches) up to `enrichTopN`. Community/social items
// (HN/Reddit/X/V2EX) already carry their own text/discussion context and are
// skipped unless they point at an external article.
import { getArticle, isReachable } from './cdp.js';
import { clip, log } from './util.js';

const DEFAULT_TYPES = ['official-release', 'official-or-blog', 'research', 'agent-tooling', 'release', 'benchmark', 'launch'];

function isHttp(u) { return typeof u === 'string' && /^https?:\/\//.test(u); }
function skipHost(u) {
  return /(news\.ycombinator|reddit\.com|x\.com|twitter\.com|v2ex\.com|huggingface\.co\/api|github\.com\/[^/]+\/[^/]+\/releases)/i.test(u);
}

export async function enrich(items, cfg = {}) {
  const topN = cfg.enrichTopN ?? 0;
  if (!topN) return items;
  if (!(await isReachable())) { log('enrich skipped: Chrome :9222 not reachable'); return items; }

  const types = cfg.enrichTypes || DEFAULT_TYPES;
  const maxChars = cfg.enrichMaxChars || 2000;
  const pause = cfg.pauseForVerification !== false;

  // items are already ranked desc; pick the best eligible ones
  const targets = [];
  for (const it of items) {
    if (targets.length >= topN) break;
    if (!isHttp(it.url) || skipHost(it.url)) continue;
    if (!types.includes(it.type)) continue;
    if (it.fullText) continue;
    targets.push(it);
  }

  log(`enrich: opening ${targets.length} article(s) for full text…`);
  let ok = 0;
  for (const it of targets) {
    try {
      const { text } = await getArticle(it.url, { label: `enrich · ${it.source}`, pauseOnChallenge: pause });
      if (text && text.length > 200) {
        it.fullText = clip(text, maxChars);
        it.enriched = true;
        ok++;
      }
    } catch (e) {
      log(`enrich failed ${it.url}:`, e.message);
    }
  }
  log(`enrich: got full text for ${ok}/${targets.length}`);
  return items;
}

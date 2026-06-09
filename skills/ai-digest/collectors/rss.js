// RSS / Atom feeds (OpenAI, DeepMind, GitHub, HF, NVIDIA, agent tooling, ...).
// Try plain fetch first; if a feed is Cloudflare-guarded or fails, fall back to
// fetching the XML through the logged-in browser (CDP). Filtered to recency.
import { XMLParser } from 'fast-xml-parser';
import { fetchText, toEpochMs, withinHours, clip, log } from '../lib/util.js';
import { browserFetch, isReachable } from '../lib/cdp.js';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  const hours = g.output?.recencyHours || 48;
  const maxPerFeed = cfg.maxPerFeed || 15;
  const cdpUp = await isReachable();
  const out = [];

  for (const feed of cfg.feeds || []) {
    let xml = null;
    try {
      xml = await fetchText(feed.url);
    } catch (e) {
      if (cdpUp) {
        try { xml = await browserFetch(feed.url, undefined, { pauseOnChallenge: false }); }
        catch (e2) { log(`RSS ${feed.name} failed (fetch+cdp):`, e2.message); }
      } else {
        log(`RSS ${feed.name} failed:`, e.message);
      }
    }
    if (!xml) continue;
    let entries = [];
    try { entries = parseFeed(xml); }
    catch (e) { log(`RSS ${feed.name} parse error:`, e.message); continue; }

    for (const en of entries.slice(0, maxPerFeed)) {
      if (!withinHours(en.publishedMs, hours)) continue;
      out.push({
        source: feed.name,
        type: feed.type || 'official-release',
        title: en.title,
        url: en.url,
        summary: clip(en.summary, 360),
        author: en.author,
        publishedMs: en.publishedMs,
      });
    }
  }
  return out;
}

export function parseFeed(xml) {
  const doc = parser.parse(xml);
  // RSS 2.0
  if (doc.rss?.channel) {
    const ch = doc.rss.channel;
    const items = arr(ch.item);
    return items.map((it) => ({
      title: text(it.title),
      url: text(it.link) || it.link?.['@_href'],
      summary: text(it.description) || text(it['content:encoded']),
      author: text(it['dc:creator']) || text(it.author),
      publishedMs: toEpochMs(text(it.pubDate) || text(it['dc:date'])),
    }));
  }
  // Atom
  if (doc.feed) {
    const items = arr(doc.feed.entry);
    return items.map((it) => ({
      title: text(it.title),
      url: linkOf(it.link),
      summary: text(it.summary) || text(it.content),
      author: text(it.author?.name),
      publishedMs: toEpochMs(text(it.updated) || text(it.published)),
    }));
  }
  // RDF / RSS 1.0
  if (doc['rdf:RDF']) {
    const items = arr(doc['rdf:RDF'].item);
    return items.map((it) => ({
      title: text(it.title),
      url: text(it.link),
      summary: text(it.description),
      author: text(it['dc:creator']),
      publishedMs: toEpochMs(text(it['dc:date'])),
    }));
  }
  return [];
}

const arr = (x) => (Array.isArray(x) ? x : x ? [x] : []);
function text(x) {
  if (x == null) return '';
  if (typeof x === 'string' || typeof x === 'number') return String(x);
  if (typeof x === 'object') return x['#text'] || x['@_href'] || '';
  return '';
}
function linkOf(link) {
  const a = arr(link);
  const alt = a.find((l) => l['@_rel'] === 'alternate') || a[0];
  return alt?.['@_href'] || text(alt);
}

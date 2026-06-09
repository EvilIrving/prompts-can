// arXiv recent papers via the Atom export API (plain HTTP).
import { XMLParser } from 'fast-xml-parser';
import { fetchText, toEpochMs, withinHours, clip, log } from '../lib/util.js';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  const hours = g.output?.recencyHours || 48; // follows the global window (weekly works)
  const cats = (cfg.categories || []).map((c) => `cat:${c}`).join('+OR+');
  const out = [];

  for (const q of cfg.queries || ['large language model']) {
    const search = `(${cats})+AND+all:${encodeURIComponent(q)}`;
    const url = `http://export.arxiv.org/api/query?search_query=${search}&sortBy=submittedDate&sortOrder=descending&max_results=${cfg.maxPerQuery || 20}`;
    try {
      const xml = await fetchText(url);
      const doc = parser.parse(xml);
      const entries = Array.isArray(doc.feed?.entry) ? doc.feed.entry : doc.feed?.entry ? [doc.feed.entry] : [];
      for (const e of entries) {
        const published = toEpochMs(e.published);
        if (!withinHours(published, hours)) continue;
        const authors = (Array.isArray(e.author) ? e.author : [e.author]).filter(Boolean).map((a) => a.name);
        out.push({
          source: 'arXiv',
          type: 'research',
          title: String(e.title || '').replace(/\s+/g, ' ').trim(),
          url: e.id,
          summary: clip(e.summary, 400),
          author: authors.slice(0, 4).join(', '),
          publishedMs: published,
          query: q,
        });
      }
    } catch (err) {
      log(`arXiv "${q}" failed:`, err.message);
    }
  }
  const seen = new Set();
  return out.filter((x) => (seen.has(x.url) ? false : seen.add(x.url)))
    .slice(0, cfg.maxPerSource || g.output?.maxItemsPerSource || 20);
}

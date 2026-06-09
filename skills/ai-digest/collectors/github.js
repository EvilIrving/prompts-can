// GitHub: recent releases for watched repos + search hits for topical queries.
// Uses the REST API (plain HTTP). Set GITHUB_TOKEN to raise rate limits.
import { fetchJson, toEpochMs, withinHours, clip, log } from '../lib/util.js';

function ghHeaders() {
  const h = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) h.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  // Releases follow the global window but with a floor so a daily run still
  // catches the last few days of (sparse) releases.
  const hours = Math.max(g.output?.recencyHours || 48, 72);
  const out = [];

  // 1) latest releases for watched repos
  for (const repo of cfg.releaseRepos || []) {
    try {
      const rel = await fetchJson(`https://api.github.com/repos/${repo}/releases?per_page=3`, { headers: ghHeaders() });
      for (const r of rel || []) {
        const published = toEpochMs(r.published_at);
        if (!withinHours(published, hours)) continue;
        out.push({
          source: `GitHub · ${repo}`,
          type: 'release',
          title: `${repo} ${r.tag_name || r.name || ''}`.trim(),
          url: r.html_url,
          summary: clip(r.body, 400),
          author: r.author?.login,
          publishedMs: published,
        });
      }
    } catch (e) {
      log(`GitHub releases ${repo} failed:`, e.message);
    }
  }

  // 2) topical search (recently pushed, sorted by stars). "Trending" looks back
  // at least 14 days regardless of the report window, since trending ≠ created.
  const days = Math.max(Math.ceil(hours / 24), 14);
  const sinceDate = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  for (const q of cfg.searchQueries || []) {
    try {
      const u = `https://api.github.com/search/repositories?q=${encodeURIComponent(`${q} pushed:>${sinceDate}`)}&sort=stars&order=desc&per_page=8`;
      const res = await fetchJson(u, { headers: ghHeaders() });
      for (const it of res.items || []) {
        out.push({
          source: 'GitHub Trending',
          type: 'repo',
          title: it.full_name,
          url: it.html_url,
          summary: clip(it.description, 240),
          points: it.stargazers_count,
          publishedMs: toEpochMs(it.pushed_at),
          createdMs: toEpochMs(it.created_at),
          trending: true, // hot now, not necessarily created recently
          query: q,
        });
      }
    } catch (e) {
      log(`GitHub search "${q}" failed:`, e.message);
    }
  }

  const seen = new Set();
  return out.filter((x) => (seen.has(x.url) ? false : seen.add(x.url)))
    .slice(0, cfg.maxPerSource || g.output?.maxItemsPerSource || 20);
}

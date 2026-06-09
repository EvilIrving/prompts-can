// Hugging Face trending/new models via the public API (plain HTTP).
import { fetchJson, toEpochMs, clip, log } from '../lib/util.js';

export async function collect(cfg = {}, g = {}) {
  if (cfg.enabled === false) return [];
  const out = [];
  for (const url of cfg.modelUrls || []) {
    try {
      const models = await fetchJson(url);
      for (const m of models) {
        out.push({
          source: 'Hugging Face',
          type: 'model-release',
          title: m.modelId || m.id,
          url: `https://huggingface.co/${m.modelId || m.id}`,
          summary: clip(
            `${(m.pipeline_tag || '')} · ${(m.tags || []).slice(0, 6).join(', ')}`.trim(),
            200
          ),
          points: m.likes || 0,
          downloads: m.downloads || 0,
          publishedMs: toEpochMs(m.lastModified || m.createdAt),
          trending: true, // top by likes/downloads — popular now, not new
        });
      }
    } catch (e) {
      log('HF feed failed:', e.message);
    }
  }
  // de-emphasise stale; keep the most-liked / most-recent mix
  const seen = new Set();
  const uniq = out.filter((x) => (seen.has(x.url) ? false : seen.add(x.url)));
  uniq.sort((a, b) => (b.points || 0) - (a.points || 0));
  return uniq.slice(0, cfg.maxPerSource || g.output?.maxItemsPerSource || 20);
}

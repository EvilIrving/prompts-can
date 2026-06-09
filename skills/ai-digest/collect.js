#!/usr/bin/env node
// Orchestrator. Reads sources.json, runs every enabled collector (CDP for gated
// sources, plain HTTP for APIs/RSS), merges + dedupes + ranks, and writes a
// material bundle for the writer step:
//   out/digest-<date>.json   (structured, machine-clean)
//   out/digest-<date>.md     (human/Claude-readable raw material, grouped)
//
// It does NOT write the final article. Claude reads the .md and composes one
// coherent piece (see SKILL.md §writing). Run chrome-launch.js first so the
// CDP sources (X, V2EX, JS pages) work; HTTP sources run regardless.
//
//   node collect.js                       # uses ./sources.json
//   node collect.js --sources path.json --out ./out --hours 36

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dedupe, log, settleAll } from './lib/util.js';
import { disconnect, isReachable } from './lib/cdp.js';
import { enrich } from './lib/enrich.js';

import * as hn from './collectors/hn.js';
import * as rss from './collectors/rss.js';
import * as huggingface from './collectors/huggingface.js';
import * as arxiv from './collectors/arxiv.js';
import * as github from './collectors/github.js';
import * as web from './collectors/web.js';
import * as x from './collectors/x.js';
import * as v2ex from './collectors/v2ex.js';
import * as reddit from './collectors/reddit.js';
import * as producthunt from './collectors/producthunt.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const COLLECTORS = [
  ['hn', hn],
  ['rss', rss],
  ['huggingface', huggingface],
  ['arxiv', arxiv],
  ['github', github],
  ['web', web],
  ['x', x],
  ['v2ex', v2ex],
  ['reddit', reddit],
  ['producthunt', producthunt],
];

function argval(flag, def) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

async function main() {
  const sourcesPath = path.resolve(argval('--sources', path.join(__dirname, 'sources.json')));
  const outDir = path.resolve(argval('--out', path.join(__dirname, 'out')));
  const cfg = JSON.parse(fs.readFileSync(sourcesPath, 'utf8'));
  // Time window: --days N (whole-week report = --days 7) or --hours N.
  // This single number drives EVERY collector's recency filter + Reddit/HN
  // "top of day|week|month" selection, so weekly/monthly reports just work.
  if (argval('--days')) cfg.output = { ...(cfg.output || {}), recencyHours: Number(argval('--days')) * 24 };
  if (argval('--hours')) cfg.output = { ...(cfg.output || {}), recencyHours: Number(argval('--hours')) };
  fs.mkdirSync(outDir, { recursive: true });

  const cdpUp = await isReachable();
  log(cdpUp ? 'Chrome :9222 reachable — CDP sources enabled' : 'Chrome :9222 NOT reachable — CDP sources will be skipped/flagged');

  const tasks = COLLECTORS
    .filter(([key]) => cfg[key] && cfg[key].enabled !== false)
    .map(([key, mod]) => async () => {
      const t0 = Date.now();
      try {
        const items = await mod.collect(cfg[key], cfg);
        log(`✓ ${key}: ${items.length} items (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        return items.map((it) => ({ ...it, _collector: key }));
      } catch (e) {
        log(`✗ ${key} crashed:`, e.message);
        return [];
      }
    });

  const settled = await settleAll(tasks);
  let items = settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));

  // dedupe + rank
  items = dedupe(items);
  items = rank(items);
  const cap = cfg.output?.maxTotalItems || 160;
  const gaps = items.filter((i) => i.gap);
  let real = items.filter((i) => !i.gap).slice(0, cap);

  // enrichment: open the top links and read full article bodies (opt-in)
  const enrichTopN = Number(argval('--enrich', cfg.output?.enrichTopN || 0));
  if (enrichTopN) {
    real = await enrich(real, { ...(cfg.output || {}), enrichTopN });
  }

  const date = new Date().toISOString().slice(0, 10);
  const bundle = {
    generatedAt: new Date().toISOString(),
    date,
    counts: countBy(real, '_collector'),
    totalItems: real.length,
    gaps: gaps.map((g) => ({ source: g.source, note: g.summary || g.title })),
    cdpReachable: cdpUp,
    items: real,
  };

  const jsonPath = path.join(outDir, `digest-${date}.json`);
  const mdPath = path.join(outDir, `digest-${date}.md`);
  fs.writeFileSync(jsonPath, JSON.stringify(bundle, null, 2));
  fs.writeFileSync(mdPath, renderMd(bundle));

  await disconnect();
  log(`\nDONE → ${jsonPath}\n        ${mdPath}`);
  log(`Items: ${real.length} | Gaps: ${gaps.length} | by source: ${JSON.stringify(bundle.counts)}`);
}

// Relevance score: recency + engagement + source-type weight.
// NOTE on "trending" items (GitHub trending, Product Hunt today, HF trending,
// HN front page, Reddit top): their relevance is "hot right now", NOT "created
// today". A repo trending today may be years old. We therefore neutralise the
// recency term for trending items (give them a fixed mid recency) and lean on
// engagement instead, so they aren't unfairly buried for being old.
function rank(items) {
  const now = Date.now();
  const typeWeight = {
    'official-release': 5, release: 5, 'model-release': 4, research: 3,
    'agent-tooling': 4, benchmark: 4, social: 3, 'community-discussion': 2,
    repo: 3, 'official-or-blog': 4, launch: 4,
  };
  return items
    .map((it) => {
      const ageH = it.publishedMs ? (now - it.publishedMs) / 3.6e6 : 48;
      const recency = it.trending ? 0.6 : Math.max(0, 72 - ageH) / 72; // 0..1
      const eng = Math.log10((it.points || 0) + (it.comments || 0) + (it.downloads || 0) / 1000 + 1);
      const tw = typeWeight[it.type] || 2;
      it._score = recency * 4 + eng * (it.trending ? 2.2 : 1.5) + tw;
      return it;
    })
    .sort((a, b) => b._score - a._score);
}

function countBy(arr, key) {
  return arr.reduce((m, x) => ((m[x[key]] = (m[x[key]] || 0) + 1), m), {});
}

// Group by collector into readable raw material for the writer.
function renderMd(b) {
  const groups = {};
  for (const it of b.items) (groups[it._collector] ||= []).push(it);
  const order = ['rss', 'web', 'github', 'producthunt', 'huggingface', 'arxiv', 'hn', 'reddit', 'v2ex', 'x'];
  const titles = {
    rss: 'Official blogs & releases (RSS)', web: 'Official / benchmark pages (rendered)',
    github: 'GitHub releases & trending', producthunt: 'Product Hunt (today\'s launches)',
    huggingface: 'Hugging Face models', arxiv: 'arXiv papers', hn: 'Hacker News',
    reddit: 'Reddit', v2ex: 'V2EX', x: 'X / Twitter',
  };
  let md = `# Digest raw material — ${b.date}\n\n`;
  md += `_Generated ${b.generatedAt}. ${b.totalItems} items. CDP reachable: ${b.cdpReachable}._\n\n`;
  md += `> This is source material, NOT the final article. Weave it into one coherent piece per SKILL.md.\n\n`;
  if (b.gaps.length) {
    md += `## ⚠️ Gaps (state honestly, do not fabricate)\n`;
    for (const g of b.gaps) md += `- ${g.source}: ${g.note}\n`;
    md += `\n`;
  }
  for (const key of Object.keys(groups).sort((a, c) => order.indexOf(a) - order.indexOf(c))) {
    md += `## ${titles[key] || key}\n\n`;
    for (const it of groups[key]) {
      const ts = (ms) => new Date(ms).toISOString().slice(0, 10);
      let when;
      if (it.trending) {
        // "hot now", not necessarily new — say so, and show creation date if known
        when = it.createdMs ? `🔥 trending · created ${ts(it.createdMs)}` : '🔥 trending now';
      } else {
        when = it.publishedMs ? new Date(it.publishedMs).toISOString().slice(0, 16).replace('T', ' ') : 'date n/a';
      }
      const meta = [
        it.author && `by ${it.author}`,
        it.points != null && `${it.points} pts`,
        it.comments != null && `${it.comments} comments`,
        it.downloads != null && `${it.downloads} dl`,
      ].filter(Boolean).join(' · ');
      md += `### ${it.title}\n`;
      if (it.url) md += `${it.url}\n`;
      md += `_${when}${meta ? ' · ' + meta : ''}${it.enriched ? ' · full text ✓' : ''}_\n`;
      const body = it.text || it.summary;
      if (body) md += `\n${body}\n`;
      if (it.fullText) md += `\n**Full text:**\n${it.fullText}\n`;
      if (it.discussionUrl && it.discussionUrl !== it.url) md += `\nDiscussion: ${it.discussionUrl}\n`;
      md += `\n`;
    }
  }
  return md;
}

main().catch((e) => { log('FATAL', e); process.exit(1); });

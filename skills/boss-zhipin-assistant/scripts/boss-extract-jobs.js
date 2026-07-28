#!/usr/bin/env node
/**
 * boss-extract-jobs.js — 抽取岗位列表（boss-zhipin-assistant）
 *
 * 【本文件即说明书】请在 skills/boss-zhipin-assistant 上下文使用；依赖 scripts/lib.js 与 Chrome CDP。
 *
 * 意图: 从当前 Boss 页面抽取职位信息。
 *
 * 依赖:
 *   - Node.js；同目录 lib.js
 *   - 先启动: node browser-start.js 并登录 zhipin
 *
 * 用法:
 *   node boss-extract-jobs.js
 *
 * 故障:
 *   · 连不上 Chrome → browser-start.js；端口见 lib.js DEFAULT_PORT
 *   · 未登录 → boss-login-check.js；浏览器内登录
 *   · 模块错误 → 在 skill 目录按 package.json npm install（若有）
 *   · 完整流程见上级 SKILL.md
 */

import fs from 'node:fs';
import { activePage, DEFAULT_PORT, evaluate, parseArgs, printJson } from './lib.js';

const args = parseArgs();
const client = await activePage(Number(args.port || DEFAULT_PORT));
try {
  const jobs = await evaluate(client, `(() => {
    const clean = s => (s || '').replace(/\\s+/g, ' ').trim();
    const abs = href => { try { return new URL(href, location.href).href; } catch { return href || ''; } };
    const salaryRe = /(\\d+\\s*[-–—]\\s*\\d+\\s*[Kk]|\\d+\\s*[Kk]以上|面议)/;
    const cards = [];
    const seen = new Set();

    const anchors = Array.from(document.querySelectorAll('a[href*="job_detail"], a[href*="/job/"]'));
    for (const a of anchors) {
      const card = a.closest('li, .job-card-wrapper, .job-card-body, .job-list-box > div, [class*=job-card], [class*=job-list]') || a.parentElement;
      if (!card) continue;
      const text = clean(card.innerText);
      if (text.length < 20 || text.length > 2500) continue;
      const href = abs(a.getAttribute('href'));
      const key = href || text.slice(0, 120);
      if (seen.has(key)) continue;
      seen.add(key);

      const lines = text.split(/\\n| {2,}/).map(clean).filter(Boolean);
      const salary = (text.match(salaryRe) || [])[0] || '';
      const title = clean(a.innerText) || lines[0] || '';
      const company = lines.find(x => /公司|科技|信息|网络|智能|集团|有限|工作室|团队/.test(x) && x !== title) || '';
      cards.push({
        index: cards.length + 1,
        title,
        company,
        salary,
        href,
        text,
        lines: lines.slice(0, 30)
      });
    }

    return {
      url: location.href,
      title: document.title,
      count: cards.length,
      jobs: cards.slice(0, 100)
    };
  })()`);

  if (args.output) fs.writeFileSync(args.output, JSON.stringify(jobs, null, 2));
  printJson(jobs);
} finally {
  await client.close();
}

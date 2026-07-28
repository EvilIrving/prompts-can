#!/usr/bin/env node
/**
 * boss-record.js — 录制/记录操作（boss-zhipin-assistant）
 *
 * 【本文件即说明书】请在 skills/boss-zhipin-assistant 上下文使用；依赖 scripts/lib.js 与 Chrome CDP。
 *
 * 意图: 辅助记录 Boss 页面操作流程。
 *
 * 依赖:
 *   - Node.js；同目录 lib.js
 *   - 先启动: node browser-start.js 并登录 zhipin
 *
 * 用法:
 *   node boss-record.js
 *
 * 故障:
 *   · 连不上 Chrome → browser-start.js；端口见 lib.js DEFAULT_PORT
 *   · 未登录 → boss-login-check.js；浏览器内登录
 *   · 模块错误 → 在 skill 目录按 package.json npm install（若有）
 *   · 完整流程见上级 SKILL.md
 */

import fs from 'node:fs';
import { ensureDirs, parseArgs, printJson, RECORD_FILE } from './lib.js';

ensureDirs();
const args = parseArgs();
const action = args._[0] || 'list';

function readRecords() {
  if (!fs.existsSync(RECORD_FILE)) return [];
  return fs.readFileSync(RECORD_FILE, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
}

if (action === 'list') {
  printJson({ file: RECORD_FILE, records: readRecords() });
} else if (action === 'check') {
  const href = args.href || args._[1];
  if (!href) throw new Error('Usage: boss-record.js check --href <job-url>');
  const found = readRecords().find(r => r.href === href);
  printJson({ exists: Boolean(found), record: found || null });
} else if (action === 'add') {
  const record = {
    ts: new Date().toISOString(),
    href: args.href || '',
    title: args.title || '',
    company: args.company || '',
    status: args.status || 'prepared',
    note: args.note || ''
  };
  if (!record.href && !record.title) throw new Error('Usage: boss-record.js add --href <url> --title <title> [--company x] [--status prepared|sent|skipped]');
  fs.appendFileSync(RECORD_FILE, JSON.stringify(record) + '\n');
  printJson({ ok: true, file: RECORD_FILE, record });
} else {
  throw new Error(`Unknown action: ${action}`);
}

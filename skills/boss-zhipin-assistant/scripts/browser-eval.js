#!/usr/bin/env node
/**
 * browser-eval.js — 页内执行 JS（boss-zhipin-assistant）
 *
 * 【本文件即说明书】请在 skills/boss-zhipin-assistant 上下文使用；依赖 scripts/lib.js 与 Chrome CDP。
 *
 * 意图: 在当前页 evaluate 代码。
 *
 * 依赖:
 *   - Node.js；同目录 lib.js
 *   - 先启动: node browser-start.js 并登录 zhipin
 *
 * 用法:
 *   node browser-eval.js 'code'
 *
 * 故障:
 *   · 连不上 Chrome → browser-start.js；端口见 lib.js DEFAULT_PORT
 *   · 未登录 → boss-login-check.js；浏览器内登录
 *   · 模块错误 → 在 skill 目录按 package.json npm install（若有）
 *   · 完整流程见上级 SKILL.md
 */

import { activePage, DEFAULT_PORT, evaluate, parseArgs, printJson } from './lib.js';

const args = parseArgs();
const code = args._.join(' ') || args.code;
if (!code) {
  console.error('Usage: browser-eval.js <javascript> [--port 9222]');
  process.exit(1);
}

const client = await activePage(Number(args.port || DEFAULT_PORT));
try {
  const value = await evaluate(client, code);
  if (typeof value === 'string') console.log(value);
  else printJson(value);
} finally {
  await client.close();
}

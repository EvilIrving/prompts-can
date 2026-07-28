#!/usr/bin/env node
/**
 * browser-nav.js — 页面导航（boss-zhipin-assistant）
 *
 * 【本文件即说明书】请在 skills/boss-zhipin-assistant 上下文使用；依赖 scripts/lib.js 与 Chrome CDP。
 *
 * 意图: 在调试 Chrome 中打开 URL。
 *
 * 依赖:
 *   - Node.js；同目录 lib.js
 *   - 先启动: node browser-start.js 并登录 zhipin
 *
 * 用法:
 *   node browser-nav.js <url>
 *
 * 故障:
 *   · 连不上 Chrome → browser-start.js；端口见 lib.js DEFAULT_PORT
 *   · 未登录 → boss-login-check.js；浏览器内登录
 *   · 模块错误 → 在 skill 目录按 package.json npm install（若有）
 *   · 完整流程见上级 SKILL.md
 */

import CDP from 'chrome-remote-interface';
import { DEFAULT_PORT, parseArgs, printJson, wait } from './lib.js';

const args = parseArgs();
const url = args._[0] || args.url;
if (!url) {
  console.error('Usage: browser-nav.js <url> [--new] [--port 9222]');
  process.exit(1);
}
const port = Number(args.port || DEFAULT_PORT);

let target;
if (args.new) target = await CDP.New({ port });
else {
  const targets = await CDP.List({ port });
  target = targets.find(t => t.type === 'page') || await CDP.New({ port });
}

const client = await CDP({ target, port });
try {
  const { Page, Runtime } = client;
  await Page.enable();
  await Runtime.enable();
  await Page.navigate({ url });
  await Page.loadEventFired();
  await wait(Number(args.wait || 1200));
  const title = await Runtime.evaluate({ expression: 'document.title', returnByValue: true });
  printJson({ ok: true, url, title: title.result.value });
} finally {
  await client.close();
}

#!/usr/bin/env node
/**
 * browser-screenshot.js — 截图（boss-zhipin-assistant）
 *
 * 【本文件即说明书】请在 skills/boss-zhipin-assistant 上下文使用；依赖 scripts/lib.js 与 Chrome CDP。
 *
 * 意图: 当前页截图。
 *
 * 依赖:
 *   - Node.js；同目录 lib.js
 *   - 先启动: node browser-start.js 并登录 zhipin
 *
 * 用法:
 *   node browser-screenshot.js
 *
 * 故障:
 *   · 连不上 Chrome → browser-start.js；端口见 lib.js DEFAULT_PORT
 *   · 未登录 → boss-login-check.js；浏览器内登录
 *   · 模块错误 → 在 skill 目录按 package.json npm install（若有）
 *   · 完整流程见上级 SKILL.md
 */

import fs from 'node:fs';
import path from 'node:path';
import { activePage, DEFAULT_PORT, ensureDirs, parseArgs, SCREENSHOT_DIR, printJson } from './lib.js';

const args = parseArgs();
ensureDirs();
const client = await activePage(Number(args.port || DEFAULT_PORT));
try {
  const { data } = await client.Page.captureScreenshot({ format: 'png', fromSurface: true });
  const file = args.output || path.join(SCREENSHOT_DIR, `boss-${new Date().toISOString().replace(/[:.]/g, '-')}.png`);
  fs.writeFileSync(file, Buffer.from(data, 'base64'));
  printJson({ ok: true, file });
} finally {
  await client.close();
}

#!/usr/bin/env node
/**
 * chrome-launch.js — 为 ai-digest 启动可 CDP 调试的本机 Chrome
 *
 * 【本文件即说明书】属于 skills/ai-digest；单独拷走需能找到本机 Chrome。
 *
 * 意图:
 *   用独立 profile 启动本地 Chrome 并打开远程调试端口（默认 9222），
 *   供 collect.js 的 X/V2EX 等需登录源使用。可重复运行，已启动则跳过。
 *
 * 依赖: Node.js 18+、已安装 Google Chrome / Chromium
 *
 * 用法:
 *   node chrome-launch.js
 *   CDP_PORT=9222 node chrome-launch.js
 *   # 首次在窗口内登录 X / V2EX 等，之后复用会话
 *
 * 故障:
 *   · 找不到 Chrome → 安装 Chrome 或改脚本内路径
 *   · 端口占用但无响应 → 关掉残留 Chrome 或换 CDP_PORT
 *   · collect 仍失败 → 确认本窗口已登录对应站点
 */

import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const PORT = process.env.CDP_PORT || '9222';
const PROFILE = process.env.CDP_PROFILE || path.join(os.homedir(), '.ai-digest-chrome');

async function already() {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/version`, { signal: AbortSignal.timeout(2000) });
    return r.ok;
  } catch {
    return false;
  }
}

function findChrome() {
  const candidates =
    process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
          '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
        ]
      : process.platform === 'win32'
      ? [
          'C:/Program Files/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return candidates.find((p) => fs.existsSync(p)) || (process.platform === 'darwin' ? candidates[0] : 'google-chrome');
}

(async () => {
  if (await already()) {
    console.error(`Chrome already debuggable on :${PORT}`);
    process.exit(0);
  }
  fs.mkdirSync(PROFILE, { recursive: true });
  const bin = findChrome();
  const args = [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-blink-features=AutomationControlled',
  ];
  console.error('launching:', bin, '\nprofile:', PROFILE, '\nport:', PORT);
  const child = spawn(bin, args, { detached: true, stdio: 'ignore' });
  child.unref();
  // wait until reachable
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await already()) {
      console.error(`Chrome is up on :${PORT}. Log in to gated sites once, then run: node collect.js`);
      process.exit(0);
    }
  }
  console.error('Chrome did not become debuggable in time; check the window manually.');
  process.exit(1);
})();

/**
 * lib.js — boss-zhipin-assistant 脚本公共库（非独立 CLI）
 *
 * 【本文件即说明书】被同目录其它 node 脚本 import，一般不直接执行。
 * 意图: 提供 DATA_DIR、端口、parseArgs、ensureDirs 等共享工具。
 * 故障: 若 import 失败，确认与调用脚本位于同一 scripts/ 目录。
 */

import CDP from 'chrome-remote-interface';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DEFAULT_PORT = Number(process.env.BOSS_BROWSER_PORT || 9222);
export const DATA_DIR = process.env.BOSS_AGENT_DIR || path.join(os.homedir(), '.boss-zhipin-agent');
export const SCREENSHOT_DIR = path.join(DATA_DIR, 'screenshots');
export const RECORD_FILE = path.join(DATA_DIR, 'applications.jsonl');

export function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

export function parseArgs(argv = process.argv.slice(2)) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      args._.push(arg);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) args[key] = true;
    else args[key] = argv[++i];
  }
  return args;
}

export async function activePage(port = DEFAULT_PORT) {
  const targets = await CDP.List({ port });
  const pages = targets.filter(t => t.type === 'page');
  const target = pages.find(t => t.url && t.url !== 'about:blank') || pages[0];
  if (!target) throw new Error(`No Chrome page found on port ${port}. Run scripts/browser-start.js first.`);
  const client = await CDP({ target, port });
  await client.Page.enable();
  await client.Runtime.enable();
  return client;
}

export async function evaluate(client, expression, options = {}) {
  const result = await client.Runtime.evaluate({
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
    ...options,
  });
  if (result.exceptionDetails) {
    const text = result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Evaluation failed';
    throw new Error(text);
  }
  return result.result?.value;
}

export async function wait(ms) {
  await new Promise(resolve => setTimeout(resolve, ms));
}

export function printJson(value) {
  console.log(JSON.stringify(value, null, 2));
}

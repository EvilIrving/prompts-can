#!/usr/bin/env node
/**
 * boss-login-check.js — 检查 BOSS 登录态（boss-zhipin-assistant）
 *
 * 【本文件即说明书】请在 skills/boss-zhipin-assistant 上下文使用；依赖 scripts/lib.js 与 Chrome CDP。
 *
 * 意图: 检测调试浏览器是否已登录 Boss。
 *
 * 依赖:
 *   - Node.js；同目录 lib.js
 *   - 先启动: node browser-start.js 并登录 zhipin
 *
 * 用法:
 *   node boss-login-check.js
 *
 * 故障:
 *   · 连不上 Chrome → browser-start.js；端口见 lib.js DEFAULT_PORT
 *   · 未登录 → boss-login-check.js；浏览器内登录
 *   · 模块错误 → 在 skill 目录按 package.json npm install（若有）
 *   · 完整流程见上级 SKILL.md
 */

import { activePage, DEFAULT_PORT, evaluate, parseArgs, printJson } from './lib.js';

const args = parseArgs();
const client = await activePage(Number(args.port || DEFAULT_PORT));
try {
  const state = await evaluate(client, `(() => {
    const text = document.body?.innerText || '';
    const url = location.href;
    const title = document.title;
    const loginHints = ['登录', '扫码登录', '验证码', '安全验证', '请完成验证'];
    const hasLoginOrVerify = loginHints.some(s => text.includes(s)) && !text.includes('退出登录');
    const hasJobContent = /职位|薪资|立即沟通|继续沟通|Boss直聘|BOSS直聘/i.test(text);
    return {
      url,
      title,
      likelyLoggedIn: hasJobContent && !hasLoginOrVerify,
      needsManualAction: hasLoginOrVerify,
      hints: loginHints.filter(s => text.includes(s)),
      textSample: text.slice(0, 1000)
    };
  })()`);
  printJson(state);
} finally {
  await client.close();
}

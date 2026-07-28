#!/usr/bin/env node
/**
 * boss-apply-assisted.js — 辅助投递（boss-zhipin-assistant）
 *
 * 【本文件即说明书】请在 skills/boss-zhipin-assistant 上下文使用；依赖 scripts/lib.js 与 Chrome CDP。
 *
 * 意图: 半自动辅助投递流程（需人工确认关键步骤）。
 *
 * 依赖:
 *   - Node.js；同目录 lib.js
 *   - 先启动: node browser-start.js 并登录 zhipin
 *
 * 用法:
 *   node boss-apply-assisted.js
 *
 * 故障:
 *   · 连不上 Chrome → browser-start.js；端口见 lib.js DEFAULT_PORT
 *   · 未登录 → boss-login-check.js；浏览器内登录
 *   · 模块错误 → 在 skill 目录按 package.json npm install（若有）
 *   · 完整流程见上级 SKILL.md
 */

import { activePage, DEFAULT_PORT, evaluate, parseArgs, printJson, wait } from './lib.js';

const args = parseArgs();
const message = args.message || args._.join(' ');
const confirm = Boolean(args.confirm);
const send = Boolean(args.send);

const client = await activePage(Number(args.port || DEFAULT_PORT));
try {
  const scan = await evaluate(client, `(() => {
    const clean = s => (s || '').replace(/\\s+/g, ' ').trim();
    const clickable = Array.from(document.querySelectorAll('button, a, [role="button"], .btn, [class*=btn]'));
    const candidates = clickable.map((el, i) => ({
      index: i,
      text: clean(el.innerText || el.textContent || el.value),
      tag: el.tagName,
      className: String(el.className || '').slice(0, 120)
    })).filter(x => /立即沟通|继续沟通|沟通|投递|打招呼|发送/.test(x.text));
    const inputs = Array.from(document.querySelectorAll('textarea, input[type="text"], [contenteditable="true"]')).map((el, i) => ({
      index: i,
      tag: el.tagName,
      placeholder: el.getAttribute('placeholder') || '',
      text: clean(el.innerText || el.value || '')
    }));
    return { url: location.href, title: document.title, candidates, inputs };
  })()`);

  if (!confirm) {
    printJson({
      dryRun: true,
      message: 'No action taken. Re-run with --confirm to click the first communication-related button. Add --send only if you explicitly want to click a final send button.',
      page: scan
    });
    process.exit(0);
  }

  const clicked = await evaluate(client, `(() => {
    const clean = s => (s || '').replace(/\\s+/g, ' ').trim();
    const els = Array.from(document.querySelectorAll('button, a, [role="button"], .btn, [class*=btn]'));
    const el = els.find(e => /立即沟通|继续沟通|沟通|投递|打招呼/.test(clean(e.innerText || e.textContent || e.value)));
    if (!el) return { clicked: false, reason: 'No communication button found' };
    el.click();
    return { clicked: true, text: clean(el.innerText || el.textContent || el.value) };
  })()`);

  await wait(1000);
  let filled = null;
  if (message) {
    const safeMessage = JSON.stringify(message);
    filled = await evaluate(client, `(() => {
      const msg = ${safeMessage};
      const el = document.querySelector('textarea, [contenteditable="true"], input[type="text"]');
      if (!el) return { filled: false, reason: 'No text input found after click' };
      el.focus();
      if (el.isContentEditable) el.innerText = msg;
      else el.value = msg;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: msg }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { filled: true, tag: el.tagName };
    })()`);
  }

  let sent = null;
  if (send) {
    sent = await evaluate(client, `(() => {
      const clean = s => (s || '').replace(/\\s+/g, ' ').trim();
      const els = Array.from(document.querySelectorAll('button, a, [role="button"], .btn, [class*=btn]'));
      const el = els.find(e => /^发送$|发送消息|立即发送/.test(clean(e.innerText || e.textContent || e.value)));
      if (!el) return { sent: false, reason: 'No final send button found' };
      el.click();
      return { sent: true, text: clean(el.innerText || el.textContent || el.value) };
    })()`);
  }

  printJson({ ok: true, clicked, filled, sent, finalSendWasExplicit: send });
} finally {
  await client.close();
}

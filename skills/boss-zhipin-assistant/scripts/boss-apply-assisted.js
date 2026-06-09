#!/usr/bin/env node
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

// CDP layer: connect to an already-running, logged-in Chrome via the DevTools
// endpoint on :9222 (Chrome DevTools Protocol). We reuse the real browser so
// JS-rendered, login-gated, and anti-bot pages (X, V2EX, Anthropic news, etc.)
// load with the user's session — exactly what plain fetch cannot do.
//
// Start Chrome first with:  node chrome-launch.js   (or browser-start.js --profile)
// Nothing here launches Chrome; we only attach.

import readline from 'node:readline';
import puppeteer from 'puppeteer-core';
import { log, sleep } from './util.js';

const DEFAULT_ENDPOINT = process.env.CDP_URL || 'http://127.0.0.1:9222';

// Interactive only when attached to a TTY (i.e. a human is watching). Scheduled
// / piped runs are non-interactive and must never block waiting for a human.
const INTERACTIVE = !!process.stdin.isTTY && process.env.AI_DIGEST_NONINTERACTIVE !== '1';
const VERIFY_TIMEOUT_MS = Number(process.env.AI_DIGEST_VERIFY_TIMEOUT || 180) * 1000;

const CHALLENGE_RE =
  /just a moment|verify you are human|checking your browser|attention required|enable javascript and cookies|unusual traffic|complete the security check|are you a robot/i;

let _browser = null;

// Look for Cloudflare challenges, captchas, or login walls on the current page.
export async function detectChallenge(page) {
  try {
    return await page.evaluate((reSrc) => {
      const re = new RegExp(reSrc, 'i');
      const title = document.title || '';
      const body = ((document.body && document.body.innerText) || '').slice(0, 4000);
      const el = document.querySelector(
        'iframe[src*="challenges.cloudflare.com"], iframe[src*="recaptcha"], iframe[title*="captcha" i], #challenge-form, #cf-challenge-running'
      );
      const loginWall =
        /\/(login|i\/flow\/login|account\/login|signin|sign_in)/i.test(location.pathname) ||
        /\b(log in to|sign in to)\b/i.test(body);
      if (el) return 'captcha/challenge widget';
      if (re.test(title) || re.test(body)) return 'verification page';
      if (loginWall) return 'login required';
      return null;
    }, CHALLENGE_RE.source);
  } catch {
    return null;
  }
}

// If the page is gated, pause and let the human solve it (interactive runs).
// Returns { paused, blocked, reason }. Never throws.
export async function waitForHuman(page, label = 'page', { timeoutMs = VERIFY_TIMEOUT_MS, pollMs = 2000 } = {}) {
  const reason = await detectChallenge(page);
  if (!reason) return { paused: false };

  if (!INTERACTIVE) {
    log(`⚠️  ${label}: ${reason} — 无人值守模式,跳过(记为 gap)。`);
    return { paused: false, blocked: true, reason };
  }

  try { await page.bringToFront(); } catch {}
  log(`\n⚠️  需要人机验证/登录 → ${label}  (${reason})`);
  log(`    请在弹出的 Chrome 窗口里完成验证或登录,然后回到终端按 Enter 继续。`);
  log(`    (验证通过后会自动继续;最多等待 ${Math.round(timeoutMs / 1000)} 秒)`);

  const rl = readline.createInterface({ input: process.stdin });
  const enter = new Promise((res) => rl.once('line', () => res('enter')));
  const start = Date.now();
  let outcome = 'timeout';
  try {
    while (Date.now() - start < timeoutMs) {
      if (!(await detectChallenge(page))) { outcome = 'cleared'; break; }
      const winner = await Promise.race([enter, sleep(pollMs).then(() => 'poll')]);
      if (winner === 'enter') { outcome = 'enter'; break; }
    }
  } finally {
    rl.close();
  }
  if (outcome === 'cleared') log(`    ✓ 验证已通过,继续。`);
  else if (outcome === 'enter') log(`    ✓ 收到,继续。`);
  else log(`    ⌛ 等待超时,继续(该来源可能不完整)。`);
  return { paused: true, reason, outcome };
}

export async function connect(endpoint = DEFAULT_ENDPOINT) {
  if (_browser && _browser.connected) return _browser;
  // resolve the webSocketDebuggerUrl from /json/version for robustness
  let browserWSEndpoint;
  try {
    const r = await fetch(endpoint.replace(/\/$/, '') + '/json/version');
    const j = await r.json();
    browserWSEndpoint = j.webSocketDebuggerUrl;
  } catch (e) {
    throw new Error(
      `Cannot reach Chrome DevTools at ${endpoint}. Start Chrome with remote debugging first (node chrome-launch.js). Original: ${e.message}`
    );
  }
  _browser = await puppeteer.connect({ browserWSEndpoint, defaultViewport: null });
  log('connected to Chrome via CDP:', endpoint);
  return _browser;
}

export async function disconnect() {
  // We only detach; we never close the user's Chrome.
  if (_browser) {
    try { await _browser.disconnect(); } catch {}
    _browser = null;
  }
}

// Run a function against a fresh page, always cleaning up the tab.
export async function withPage(fn, { reuse = false } = {}) {
  const browser = await connect();
  const page = await browser.newPage();
  await page.setUserAgent(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
  );
  try {
    return await fn(page);
  } finally {
    if (!reuse) { try { await page.close(); } catch {} }
  }
}

// Navigate and return the rendered text content of the page.
export async function getText(url, { waitMs = 4000, waitUntil = 'networkidle2', pauseOnChallenge = true, label } = {}) {
  return withPage(async (page) => {
    await page.goto(url, { waitUntil, timeout: 45000 }).catch(() => {});
    await sleep(waitMs);
    if (pauseOnChallenge) await waitForHuman(page, label || url);
    return page.evaluate(() => document.body?.innerText || '');
  });
}

// Navigate and return raw HTML (useful for XML/RSS that Cloudflare guards).
export async function getHtml(url, { waitMs = 3000, waitUntil = 'domcontentloaded', pauseOnChallenge = true, label } = {}) {
  return withPage(async (page) => {
    await page.goto(url, { waitUntil, timeout: 45000 }).catch(() => {});
    await sleep(waitMs);
    if (pauseOnChallenge) await waitForHuman(page, label || url);
    return page.content();
  });
}

// Fetch a URL from *inside* the browser context (carries cookies/session,
// passes Cloudflare since it originates from the real page). Returns string.
// If the origin page itself throws a challenge/login wall, pause for the human
// (interactive) before issuing the in-page fetch.
export async function browserFetch(url, refererOrigin, { pauseOnChallenge = true, label, waitMs = 4000 } = {}) {
  const origin = refererOrigin || new URL(url).origin;
  return withPage(async (page) => {
    await page.goto(origin, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
    await sleep(waitMs);
    if (pauseOnChallenge) await waitForHuman(page, label || origin);
    return page.evaluate(async (u) => {
      const r = await fetch(u, { credentials: 'include' });
      return await r.text();
    }, url);
  });
}

// Navigate, scroll N times to load lazy content, return innerText + extracted links.
export async function scrollAndExtract(url, {
  scrolls = 6,
  waitMsAfterNavigation = 4000,
  waitMsAfterScroll = 1500,
  evalFn = null,
  pauseOnChallenge = true,
  label,
} = {}) {
  return withPage(async (page) => {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await sleep(waitMsAfterNavigation);
    // Pause for human verification/login BEFORE we scroll & scrape, so a
    // challenge page doesn't get silently scraped and skipped.
    if (pauseOnChallenge) await waitForHuman(page, label || url);
    for (let i = 0; i < scrolls; i++) {
      await page.evaluate(() => window.scrollBy(0, window.innerHeight * 0.9));
      await sleep(waitMsAfterScroll);
    }
    if (evalFn) return page.evaluate(evalFn);
    return page.evaluate(() => ({
      text: document.body?.innerText || '',
      links: Array.from(document.querySelectorAll('a[href]'))
        .map((a) => ({ href: a.href, text: (a.textContent || '').trim() }))
        .filter((l) => l.text),
    }));
  });
}

// Open an article URL and extract its MAIN body text (Readability-lite): prefer
// <article>/<main>/[role=main], else the densest text block; strip nav/aside/
// script. Returns { title, text }. Used by the enrichment pass so the writer has
// real article content, not just the headline.
export async function getArticle(url, { waitMs = 2200, pauseOnChallenge = true, label } = {}) {
  return withPage(async (page) => {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
    await sleep(waitMs);
    if (pauseOnChallenge) await waitForHuman(page, label || url);
    return page.evaluate(() => {
      const pick = ['article', 'main', '[role="main"]', '.post', '.article', '.prose', '.markdown-body', '#content']
        .map((s) => document.querySelector(s))
        .find(Boolean);
      let root = pick;
      if (!root) {
        // densest <p> container fallback
        let best = null, bestLen = 0;
        for (const el of Array.from(document.querySelectorAll('div, section'))) {
          const len = (el.innerText || '').length;
          const ps = el.querySelectorAll('p').length;
          if (ps >= 3 && len > bestLen) { best = el; bestLen = len; }
        }
        root = best || document.body;
      }
      const clone = root.cloneNode(true);
      clone.querySelectorAll('script,style,nav,aside,footer,header,form,noscript').forEach((n) => n.remove());
      const text = (clone.innerText || '').replace(/\n{3,}/g, '\n\n').trim();
      return { title: document.title || '', text };
    });
  });
}

// Open a page, enable CDP Network monitoring, navigate + scroll, and collect all
// response bodies whose URL matches urlPattern. Returns the raw parsed responses
// plus the final page snapshot. Use this as the foundation for GraphQL / XHR
// interception on X, Reddit, or any JS-heavy SPA — the caller owns parsing.
export async function interceptResponses(url, {
  urlPattern = /./,
  scrolls = 6,
  waitMsAfterNavigation = 4000,
  waitMsAfterScroll = 1500,
  pauseOnChallenge = true,
  label,
} = {}) {
  const browser = await connect();
  const page = await browser.newPage();
  let cdpSession;
  try {
    await page.setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
    );
    cdpSession = await page.target().createCDPSession();
    await cdpSession.send('Network.enable', {
      maxResourceBufferSize: 50_000_000,
      maxTotalBufferSize: 200_000_000,
    });

    const requestMeta = new Map();
    const responses = [];

    const onResponse = (params) => {
      const u = params.response?.url || '';
      if (urlPattern.test(u)) {
        requestMeta.set(params.requestId, {
          url: u,
          status: params.response.status,
          mimeType: params.response.mimeType,
        });
      }
    };
    const onFinished = async (params) => {
      const meta = requestMeta.get(params.requestId);
      if (!meta) return;
      try {
        const raw = await cdpSession.send('Network.getResponseBody', { requestId: params.requestId });
        const text = raw.base64Encoded
          ? Buffer.from(raw.body, 'base64').toString('utf8')
          : raw.body;
        try {
          responses.push({ url: meta.url, status: meta.status, body: JSON.parse(text) });
        } catch {
          responses.push({ url: meta.url, status: meta.status, body: text });
        }
      } catch {
        // body may have been evicted from the buffer — ignore
      }
    };

    cdpSession.on('Network.responseReceived', onResponse);
    cdpSession.on('Network.loadingFinished', onFinished);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await sleep(waitMsAfterNavigation);
    if (pauseOnChallenge) await waitForHuman(page, label || url);

    for (let i = 0; i < scrolls; i++) {
      await page.evaluate(() => window.scrollBy(0, Math.floor(window.innerHeight * 1.8)));
      await sleep(waitMsAfterScroll);
    }
    await sleep(1000); // let final in-flight responses land

    cdpSession.removeListener('Network.responseReceived', onResponse);
    cdpSession.removeListener('Network.loadingFinished', onFinished);

    const snapshot = await page.evaluate(() => ({
      url: location.href,
      title: document.title,
      capturedAt: new Date().toISOString(),
      text: document.body?.innerText?.slice(0, 2000) || '',
    }));

    return { responses, page: snapshot };
  } finally {
    if (cdpSession) {
      cdpSession.removeAllListeners?.();
      try { await cdpSession.detach(); } catch {}
    }
    try { await page.close(); } catch {}
  }
}

export async function isReachable(endpoint = DEFAULT_ENDPOINT) {
  try {
    const r = await fetch(endpoint.replace(/\/$/, '') + '/json/version', { signal: AbortSignal.timeout(3000) });
    return r.ok;
  } catch {
    return false;
  }
}

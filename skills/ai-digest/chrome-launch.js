#!/usr/bin/env node
// Launch the LOCAL Chrome with remote debugging on :9222 using a dedicated
// profile so logins (X, V2EX, etc.) persist across runs. Run this once before
// collecting. Safe to re-run; it no-ops if a debuggable Chrome is already up.
//
//   node chrome-launch.js            # headful, dedicated profile
//   CDP_PORT=9222 node chrome-launch.js
//
// Log in to X / any gated site once in this window; the session is reused.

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

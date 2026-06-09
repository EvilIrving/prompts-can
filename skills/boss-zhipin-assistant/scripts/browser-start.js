#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DATA_DIR, DEFAULT_PORT, ensureDirs, parseArgs } from './lib.js';

const args = parseArgs();
ensureDirs();

const chromeCandidates = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
];

const chrome = args.chrome || chromeCandidates.find(p => fs.existsSync(p));
if (!chrome) {
  console.error('Chrome not found. Pass --chrome /path/to/Chrome.');
  process.exit(1);
}

const port = Number(args.port || DEFAULT_PORT);
const userDataDir = args['user-data-dir'] || path.join(DATA_DIR, 'chrome-profile');
const sourceProfileName = typeof args['copy-profile'] === 'string'
  ? args['copy-profile']
  : (args['copy-profile'] ? 'Default' : 'Default');
const shouldCopyProfile = Boolean(args['copy-profile']);
const sourceUserDataDir = args['source-user-data-dir'] || path.join(os.homedir(), 'Library/Application Support/Google/Chrome');

async function isChromeReady() {
  try {
    const res = await fetch(`http://localhost:${port}/json/version`, { signal: AbortSignal.timeout(1000) });
    return res.ok;
  } catch {
    return false;
  }
}

function removeChromeLocks(dir) {
  for (const name of ['SingletonLock', 'SingletonSocket', 'SingletonCookie', 'lockfile']) {
    fs.rmSync(path.join(dir, name), { force: true, recursive: true });
  }
}

function copyChromeUserDataDir() {
  const sourceProfile = path.join(sourceUserDataDir, sourceProfileName);
  if (!fs.existsSync(sourceUserDataDir)) {
    console.error(`Chrome user data dir not found: ${sourceUserDataDir}`);
    process.exit(1);
  }
  if (!fs.existsSync(sourceProfile)) {
    console.error(`Source profile not found: ${sourceProfile}`);
    console.error('Open chrome://version and check the last part of Profile Path, e.g. Default or "Profile 1".');
    process.exit(1);
  }

  console.log('Copying Chrome user data directory without modifying the original:');
  console.log(`  from: ${sourceUserDataDir}`);
  console.log(`  to:   ${userDataDir}`);
  console.log(`  profile-directory: ${sourceProfileName}`);

  fs.rmSync(userDataDir, { recursive: true, force: true });
  fs.mkdirSync(userDataDir, { recursive: true });

  const excludes = [
    '--exclude=SingletonLock',
    '--exclude=SingletonSocket',
    '--exclude=SingletonCookie',
    '--exclude=lockfile',
    '--exclude=*/Sessions/*',
    '--exclude=*/Session Storage/*',
    '--exclude=*/Current Session',
    '--exclude=*/Current Tabs',
    '--exclude=*/Last Session',
    '--exclude=*/Last Tabs',
    '--exclude=*/Cache/*',
    '--exclude=*/Code Cache/*',
    '--exclude=*/GPUCache/*',
    '--exclude=*/GrShaderCache/*',
    '--exclude=*/ShaderCache/*',
    '--exclude=*/Crashpad/*',
    '--exclude=*/BrowserMetrics*'
  ];

  const rsync = spawnSync('rsync', ['-a', '--delete', ...excludes, `${sourceUserDataDir}/`, `${userDataDir}/`], { stdio: 'inherit' });
  if (rsync.status !== 0) {
    console.error('rsync failed while copying Chrome profile.');
    process.exit(rsync.status || 1);
  }
  removeChromeLocks(userDataDir);
  console.log('Profile copy complete. Original Chrome data was not modified.');
}

if (shouldCopyProfile) copyChromeUserDataDir();
else {
  fs.mkdirSync(userDataDir, { recursive: true });
  removeChromeLocks(userDataDir);
}

if (await isChromeReady()) {
  console.log(`Chrome already running on :${port}`);
  process.exit(0);
}

const url = args._[0] || args.url || 'https://www.zhipin.com/';
const headless = Boolean(args.headless);

const chromeArgs = [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  `--profile-directory=${sourceProfileName}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-features=Translate',
];
if (headless) chromeArgs.push('--headless=new');
chromeArgs.push(url);

console.log(`Starting Chrome on :${port}`);
console.log(`Copied user-data-dir used by agent: ${userDataDir}`);
console.log('If Boss asks for login or verification, complete it manually in the visible browser.');
const child = spawn(chrome, chromeArgs, { detached: true, stdio: 'ignore' });
child.unref();

let ready = false;
for (let i = 0; i < 30; i++) {
  if (await isChromeReady()) {
    ready = true;
    break;
  }
  await new Promise(resolve => setTimeout(resolve, 500));
}

if (!ready) {
  console.error('Failed to connect to Chrome after startup.');
  process.exit(1);
}
console.log(`Chrome PID: ${child.pid}`);
console.log(`Chrome ready on http://localhost:${port}`);

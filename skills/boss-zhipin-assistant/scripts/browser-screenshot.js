#!/usr/bin/env node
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

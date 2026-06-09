#!/usr/bin/env node
import { activePage, DEFAULT_PORT, evaluate, parseArgs, printJson } from './lib.js';

const args = parseArgs();
const code = args._.join(' ') || args.code;
if (!code) {
  console.error('Usage: browser-eval.js <javascript> [--port 9222]');
  process.exit(1);
}

const client = await activePage(Number(args.port || DEFAULT_PORT));
try {
  const value = await evaluate(client, code);
  if (typeof value === 'string') console.log(value);
  else printJson(value);
} finally {
  await client.close();
}

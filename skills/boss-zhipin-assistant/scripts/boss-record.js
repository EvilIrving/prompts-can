#!/usr/bin/env node
import fs from 'node:fs';
import { ensureDirs, parseArgs, printJson, RECORD_FILE } from './lib.js';

ensureDirs();
const args = parseArgs();
const action = args._[0] || 'list';

function readRecords() {
  if (!fs.existsSync(RECORD_FILE)) return [];
  return fs.readFileSync(RECORD_FILE, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
}

if (action === 'list') {
  printJson({ file: RECORD_FILE, records: readRecords() });
} else if (action === 'check') {
  const href = args.href || args._[1];
  if (!href) throw new Error('Usage: boss-record.js check --href <job-url>');
  const found = readRecords().find(r => r.href === href);
  printJson({ exists: Boolean(found), record: found || null });
} else if (action === 'add') {
  const record = {
    ts: new Date().toISOString(),
    href: args.href || '',
    title: args.title || '',
    company: args.company || '',
    status: args.status || 'prepared',
    note: args.note || ''
  };
  if (!record.href && !record.title) throw new Error('Usage: boss-record.js add --href <url> --title <title> [--company x] [--status prepared|sent|skipped]');
  fs.appendFileSync(RECORD_FILE, JSON.stringify(record) + '\n');
  printJson({ ok: true, file: RECORD_FILE, record });
} else {
  throw new Error(`Unknown action: ${action}`);
}

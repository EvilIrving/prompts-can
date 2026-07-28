#!/usr/bin/env node
import { tmpdir } from "node:os";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const urlPattern = process.argv[2];

const b = await puppeteer.connect({ browserURL: "http://localhost:9222", defaultViewport: null });
const pages = await b.pages();
const p = pages.find((pg) => pg.url().includes(urlPattern));
if (!p) {
  console.error("no matching page for", urlPattern);
  process.exit(1);
}
const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const filepath = join(tmpdir(), `screenshot-${timestamp}.png`);
await p.screenshot({ path: filepath });
console.log(filepath);
await b.disconnect();

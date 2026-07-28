#!/usr/bin/env node
import puppeteer from "puppeteer-core";

const urlPattern = process.argv[2];
const code = process.argv.slice(3).join(" ");

const b = await puppeteer.connect({ browserURL: "http://localhost:9222", defaultViewport: null });
const pages = await b.pages();
const p = pages.find((pg) => pg.url().includes(urlPattern));

if (!p) {
  console.error("no matching page for", urlPattern);
  process.exit(1);
}

const result = await p.evaluate((c) => {
  const AsyncFunction = (async () => {}).constructor;
  return new AsyncFunction(`return (${c})`)();
}, code);

console.log(JSON.stringify(result, null, 2));
await b.disconnect();

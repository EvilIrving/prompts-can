#!/usr/bin/env node
import puppeteer from "puppeteer-core";

const b = await puppeteer.connect({ browserURL: "http://localhost:9222", defaultViewport: null });
const pages = await b.pages();
for (const p of pages) {
  console.log(p.url());
}
await b.disconnect();

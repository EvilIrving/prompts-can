#!/usr/bin/env node
import puppeteer from "puppeteer-core";

const b = await puppeteer.connect({ browserURL: "http://localhost:9222", defaultViewport: null });
const pages = await b.pages();
const p = pages.find((pg) => pg.url().includes("Downloads/AWS-Summit-2026"));
if (!p) { console.error("page not found"); process.exit(1); }

const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
p.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});

const slides = await p.evaluate(() => window.PPT_DEMO_SLIDES.map((s) => s.id));

const report = [];
for (let i = 0; i < slides.length; i++) {
  await p.evaluate((idx) => { deck.activate(idx); }, i);
  await new Promise((r) => setTimeout(r, 500));
  const info = await p.evaluate((slideId) => {
    const frames = Array.from(document.querySelectorAll("iframe.slide-frame"));
    const active = frames.find((f) => f.classList.contains("is-active"));
    if (!active || !active.contentDocument) return { slideId, error: "no active frame/doc" };
    const imgs = Array.from(active.contentDocument.querySelectorAll("img"));
    const broken = imgs.filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.getAttribute("src")?.slice(0, 60));
    return { slideId, totalImgs: imgs.length, broken };
  }, slides[i]);
  report.push(info);
}

console.log(JSON.stringify(report, null, 2));
console.log("---CONSOLE/PAGE ERRORS---");
console.log(JSON.stringify(errors, null, 2));

await b.disconnect();

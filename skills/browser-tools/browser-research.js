#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { detectBarrier } from "./lib/barrier-detection.js";

const PORT = Number(process.env.BROWSER_TOOLS_PORT || 9222);
const BROWSER_URL = `http://127.0.0.1:${PORT}`;
const STATE_FILE = path.join(os.homedir(), ".cache", "browser-tools", "research-session.json");

const args = process.argv.slice(2);
const jsonOutput = args.includes("--json");
const positional = args.filter((arg) => !arg.startsWith("--"));
let command = positional[0];
let url = positional[1];

if (command?.startsWith("http://") || command?.startsWith("https://")) {
	url = command;
	command = "open";
}

if (!command || command === "--help" || command === "help") {
	console.log("Usage:");
	console.log("  browser-research.js open <url> [--json]");
	console.log("  browser-research.js resume [--json]");
	console.log("  browser-research.js status [--json]");
	console.log("  browser-research.js <url> [--json]");
	process.exit(0);
}

if (!new Set(["open", "resume", "status"]).has(command)) {
	console.error(`Unknown command: ${command}`);
	process.exit(1);
}

if (command === "open" && !url) {
	console.error("The open command requires a URL.");
	process.exit(1);
}

function readState() {
	try {
		return JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
	} catch {
		return null;
	}
}

function writeState(state) {
	fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
	fs.writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
}

async function connect() {
	try {
		return await puppeteer.connect({ browserURL: BROWSER_URL, defaultViewport: null });
	} catch (error) {
		console.error(`Could not connect to Chrome at ${BROWSER_URL}: ${error.message}`);
		console.error("Run browser-start.js --profile first.");
		process.exit(1);
	}
}

async function targetId(page) {
	const client = await page.createCDPSession();
	try {
		const { targetInfo } = await client.send("Target.getTargetInfo");
		return targetInfo.targetId;
	} finally {
		await client.detach();
	}
}

async function selectPage(browser, state) {
	const pages = (await browser.pages()).filter((page) => !page.url().startsWith("devtools://"));
	if (state?.targetId) {
		for (const page of pages) {
			if ((await targetId(page)) === state.targetId) return page;
		}
	}
	return pages.at(-1) || browser.newPage();
}

async function waitForStableDom(page, timeoutMs = 8000) {
	const deadline = Date.now() + timeoutMs;
	let previous = "";
	let stableCount = 0;
	while (Date.now() < deadline) {
		const snapshot = await page
			.evaluate(() => `${document.readyState}:${document.body?.innerText.length || 0}:${document.body?.childElementCount || 0}`)
			.catch(() => "");
		if (snapshot && snapshot === previous) stableCount += 1;
		else stableCount = 0;
		if (stableCount >= 2) return;
		previous = snapshot;
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
}

async function captureHtml(page) {
	const client = await page.createCDPSession();
	try {
		const { root } = await client.send("DOM.getDocument", { depth: -1, pierce: true });
		const { outerHTML } = await client.send("DOM.getOuterHTML", { nodeId: root.nodeId });
		return outerHTML;
	} finally {
		await client.detach();
	}
}

function htmlToMarkdown(html) {
	const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
	turndown.use(gfm);
	turndown.addRule("removeEmptyLinks", {
		filter: (node) => node.nodeName === "A" && !node.textContent?.trim(),
		replacement: () => "",
	});
	return turndown
		.turndown(html)
		.replace(/\[\\?\[\s*\\?\]\]\([^)]*\)/g, "")
		.replace(/ +/g, " ")
		.replace(/\s+([,.])/g, "$1")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

function extractContent(html, pageUrl) {
	const dom = new JSDOM(html, { url: pageUrl });
	const document = dom.window.document;
	const article = new Readability(document).parse();
	if (article?.content) {
		return { title: article.title || document.title, content: htmlToMarkdown(article.content) };
	}

	document.querySelectorAll("script, style, noscript, nav, header, footer, aside").forEach((element) => element.remove());
	const main = document.querySelector("main, article, [role='main'], .content, #content") || document.body;
	return { title: document.title, content: htmlToMarkdown(main?.innerHTML || "") };
}

function emitBarrier(result, pageUrl) {
	const payload = { ...result, url: pageUrl };
	if (jsonOutput) {
		console.log(JSON.stringify(payload, null, 2));
	} else if (result.reason === "paywall") {
		console.log(`STATUS: BLOCKED\nREASON: paywall\nURL: ${pageUrl}`);
		console.log("The page is behind a paywall. Do not attempt to bypass it.");
	} else {
		console.log(`STATUS: PAUSED\nREASON: ${result.reason}\nURL: ${pageUrl}`);
		console.log("Complete the required action in Chrome, then run: browser-research.js resume");
	}
	process.exitCode = result.reason === "paywall" ? 3 : 2;
}

const browser = await connect();
try {
	const state = readState();
	const page = await selectPage(browser, command === "open" ? null : state);

	if (command === "open") {
		await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 }).catch((error) => {
			if (error.name !== "TimeoutError") throw error;
		});
	}

	await page.bringToFront();
	await waitForStableDom(page);
	const pageUrl = page.url();
	const currentTargetId = await targetId(page);
	writeState({ targetId: currentTargetId, url: pageUrl, updatedAt: new Date().toISOString() });

	const html = await captureHtml(page);
	const barrier = detectBarrier(html, pageUrl);
	if (command === "status") {
		const payload = { ...barrier, url: pageUrl };
		console.log(jsonOutput ? JSON.stringify(payload, null, 2) : `STATUS: ${barrier.status.toUpperCase()}\nREASON: ${barrier.reason || "none"}\nURL: ${pageUrl}`);
	} else if (barrier.status !== "ready") {
		emitBarrier(barrier, pageUrl);
	} else {
		const result = extractContent(html, pageUrl);
		if (jsonOutput) {
			console.log(JSON.stringify({ status: "ready", url: pageUrl, ...result }, null, 2));
		} else {
			console.log(`URL: ${pageUrl}`);
			if (result.title) console.log(`Title: ${result.title}`);
			console.log("");
			console.log(result.content || "(Could not extract readable content)");
		}
	}
} finally {
	await browser.disconnect();
}

#!/usr/bin/env node

/**
 * Legacy article extract. Prefer browser-research.js for barrier-aware research.
 */

import { config } from "./lib/config.js";
import {
	withBrowser,
	resolvePage,
	captureOuterHtml,
	SessionError,
	describePage,
} from "./lib/session.js";
import { extractArticle } from "./lib/extract.js";
import {
	parseCommonFlags,
	success,
	failure,
	emitJson,
	EXIT,
} from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));
const url = flags.rest[0];

if (!url || flags.help) {
	console.log("Usage: browser-content.js <url> [--target <id>] [--json]");
	console.log("\nLegacy extract. Prefer: browser-research.js open <url>");
	process.exit(url ? 0 : 1);
}

const TIMEOUT = 30000;
const timeoutId = setTimeout(() => {
	console.error("Timeout after 30s");
	process.exit(EXIT.error);
}, TIMEOUT).unref();

try {
	await withBrowser(async (browser) => {
		let page;
		let target;
		try {
			const resolved = await resolvePage(browser, {
				target: flags.target,
				preferResearchState: true,
				allowLastIfSingle: true,
			});
			page = resolved.page;
			target = resolved.target;
		} catch (error) {
			if (error instanceof SessionError && error.code === "target_ambiguous") {
				// Navigate in a new tab when ambiguous to avoid clobbering random tabs
				page = await browser.newPage();
			} else if (error instanceof SessionError && error.code === "target_not_found") {
				page = await browser.newPage();
			} else {
				throw error;
			}
		}

		await Promise.race([
			page.goto(url, { waitUntil: "networkidle2", timeout: 20000 }),
			new Promise((r) => setTimeout(r, 10000)),
		]).catch(() => {});

		const finalUrl = page.url();
		const html = await captureOuterHtml(page);
		const article = extractArticle(html, finalUrl, { maxChars: config.maxOutputChars });
		target = await describePage(page);

		const payload = success(
			"content",
			{
				url: finalUrl,
				title: article.title,
				content: article.content,
				source: article.source,
				truncated: article.truncated,
			},
			{ target },
		);

		if (flags.json) emitJson(payload, EXIT.ok);
		else {
			console.log(`URL: ${finalUrl}`);
			if (article.title) console.log(`Title: ${article.title}`);
			if (article.truncated) console.log(`(truncated to ${config.maxOutputChars} chars)`);
			console.log("");
			console.log(article.content);
		}
	});
	clearTimeout(timeoutId);
} catch (error) {
	clearTimeout(timeoutId);
	const code = error instanceof SessionError ? error.code : "execution_failed";
	const payload = failure(code, error.message, error.extras || {});
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(error.message);
	process.exit(EXIT.error);
}

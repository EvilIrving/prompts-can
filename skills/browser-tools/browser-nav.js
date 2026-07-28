#!/usr/bin/env node

import {
	withBrowser,
	resolvePage,
	describePage,
	SessionError,
} from "./lib/session.js";
import {
	parseCommonFlags,
	success,
	failure,
	emitJson,
	EXIT,
} from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));
const url = flags.rest.find((a) => !a.startsWith("--"));

if (!url || flags.help) {
	console.log("Usage: browser-nav.js <url> [--new] [--reload] [--target <id>] [--json]");
	console.log("\nExamples:");
	console.log("  browser-nav.js https://example.com");
	console.log("  browser-nav.js https://example.com --new");
	console.log("  browser-nav.js https://example.com --target ABC123 --json");
	process.exit(url ? 0 : 1);
}

try {
	await withBrowser(async (browser) => {
		let page;
		if (flags.newTab) {
			page = await browser.newPage();
		} else {
			const resolved = await resolvePage(browser, {
				target: flags.target,
				title: flags.title,
				preferResearchState: true,
			});
			page = resolved.page;
		}

		await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 }).catch((error) => {
			if (error.name !== "TimeoutError") throw error;
		});
		if (flags.reload) {
			await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 }).catch(() => {});
		}

		const target = await describePage(page);
		const payload = success(
			"nav",
			{ navigatedTo: url, finalUrl: target.url, newTab: Boolean(flags.newTab) },
			{ target },
		);

		if (flags.json) emitJson(payload, EXIT.ok);
		else {
			console.log(
				`${flags.newTab ? "Opened" : "Navigated to"}: ${target.url}${target.id ? ` [${target.id}]` : ""}`,
			);
		}
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : "navigation_failed";
	const payload = failure(code, error.message, error.extras || {});
	if (flags.json) emitJson(payload, EXIT.error);
	else {
		console.error(error.message);
		if (error.extras?.targets) {
			for (const t of error.extras.targets) console.error(`  ${t.id}  ${t.url}`);
		}
	}
	process.exit(EXIT.error);
}

#!/usr/bin/env node

/**
 * List cookies for a target tab.
 * Default: metadata only (values redacted). Use --include-values for local debug only.
 */

import {
	withBrowser,
	resolvePage,
	SessionError,
} from "./lib/session.js";
import { redactCookie } from "./lib/sanitize.js";
import {
	parseCommonFlags,
	success,
	failure,
	emitJson,
	EXIT,
} from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));

if (flags.help) {
	console.log("Usage: browser-cookies.js [--target <id>] [--url <prefix>] [--json] [--include-values]");
	console.log("\nBy default cookie values are redacted. Do not pass --include-values into model context.");
	process.exit(0);
}

try {
	await withBrowser(async (browser) => {
		const { page, target } = await resolvePage(browser, {
			target: flags.target,
			url: flags.url,
			title: flags.title,
			preferResearchState: true,
		});

		const cookies = await page.cookies();
		const data = cookies.map((c) => redactCookie(c, flags.includeValues));
		const payload = success(
			"cookies",
			{ cookies: data, count: data.length, valuesIncluded: Boolean(flags.includeValues) },
			{ target },
		);

		if (flags.json) {
			emitJson(payload, EXIT.ok);
			return;
		}

		if (!data.length) {
			console.log("(no cookies)");
			return;
		}
		for (const cookie of data) {
			console.log(`${cookie.name}: ${cookie.value}`);
			console.log(`  domain: ${cookie.domain}`);
			console.log(`  path: ${cookie.path}`);
			console.log(`  httpOnly: ${cookie.httpOnly}`);
			console.log(`  secure: ${cookie.secure}`);
			console.log("");
		}
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : "execution_failed";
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

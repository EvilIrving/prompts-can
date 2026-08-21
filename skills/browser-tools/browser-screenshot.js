#!/usr/bin/env node

import { tmpdir } from "node:os";
import { join } from "node:path";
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

if (flags.help) {
	console.log("Usage: browser-screenshot.js [--target <id>] [--url <prefix>] [--json]");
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

		const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
		const filepath = join(tmpdir(), `screenshot-${timestamp}.png`);
		await page.screenshot({ path: filepath });
		const latest = await describePage(page);

		const payload = success("screenshot", { path: filepath }, { target: latest || target });
		if (flags.json) emitJson(payload, EXIT.ok);
		else console.log(filepath);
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

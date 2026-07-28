#!/usr/bin/env node

/**
 * List browser page targets with stable CDP target IDs.
 * Usage: browser-tabs.js [list] [--json]
 */

import {
	withBrowser,
	listTargets,
	SessionError,
} from "./lib/session.js";
import { parseCommonFlags, success, failure, emitJson, emitHumanLines, EXIT } from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));
const command = flags.rest[0] || "list";

if (flags.help || command === "help") {
	console.log("Usage: browser-tabs.js [list] [--json]");
	console.log("\nList open page targets with stable IDs for --target on other commands.");
	process.exit(0);
}

if (command !== "list") {
	const payload = failure("invalid_argument", `Unknown command: ${command}`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

try {
	const payload = await withBrowser(async (browser) => {
		const targets = await listTargets(browser);
		const publicList = targets.map(({ id, url, title, type }) => ({ id, url, title, type }));
		return success("tabs", { targets: publicList, count: publicList.length });
	});

	if (flags.json) {
		emitJson(payload, EXIT.ok);
	} else {
		if (!payload.data.targets.length) {
			emitHumanLines(["(no page targets)"]);
		} else {
			for (const t of payload.data.targets) {
				emitHumanLines([`${t.id}\t${t.url}\t${t.title || ""}`]);
			}
		}
	}
} catch (error) {
	const code = error instanceof SessionError ? error.code : "browser_unavailable";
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

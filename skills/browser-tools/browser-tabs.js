#!/usr/bin/env node

/**
 * List browser page targets with stable CDP target IDs.
 * Usage: browser-tabs.js [list|close|close-all] [--target <id>] [--json]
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
	console.log("Usage:");
	console.log("  browser-tabs.js [list] [--json]");
	console.log("  browser-tabs.js close --target <id> [--json]");
	console.log("  browser-tabs.js close-all [--json]");
	console.log("\nList or close page targets in the browser-tools Chrome session.");
	process.exit(0);
}

if (!new Set(["list", "close", "close-all"]).has(command)) {
	const payload = failure("invalid_argument", `Unknown command: ${command}`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

if (command === "close" && !flags.target) {
	const payload = failure("invalid_argument", "The close command requires --target <id>.");
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

try {
	const payload = await withBrowser(async (browser) => {
		const targets = await listTargets(browser);
		if (command === "close") {
			const target = targets.find((item) => item.id === flags.target);
			if (!target) {
				throw new SessionError("target_not_found", `No page matched target ${flags.target}`, {
					targets: targets.map(({ id, url, title, type }) => ({ id, url, title, type })),
				});
			}
			await target._page.close();
			return success("close", { closed: [{ id: target.id, url: target.url, title: target.title }], count: 1 });
		}
		if (command === "close-all") {
			const closed = targets.map(({ id, url, title }) => ({ id, url, title }));
			await Promise.all(targets.map((target) => target._page.close()));
			return success("close-all", { closed, count: closed.length });
		}
		const publicList = targets.map(({ id, url, title, type }) => ({ id, url, title, type }));
		return success("tabs", { targets: publicList, count: publicList.length });
	});

	if (flags.json) {
		emitJson(payload, EXIT.ok);
	} else {
		if (command !== "list") {
			emitHumanLines([`Closed ${payload.data.count} page target(s).`]);
		} else if (!payload.data.targets.length) {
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

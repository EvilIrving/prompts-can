#!/usr/bin/env node

/**
 * Semantic find fallback when refs are stale or unknown.
 *   browser-find.js role button click --name "Submit"
 *   browser-find.js text "Load more" click
 *   browser-find.js label "Email" fill --value "a@b.com"
 */

import {
	withBrowser,
	resolvePage,
	describePage,
	waitForStableDom,
	SessionError,
} from "./lib/session.js";
import { findInPage } from "./lib/find.js";
import { scopedEvaluate } from "./lib/frames.js";
import { parseCommonFlags, success, failure, emitJson, EXIT } from "./lib/result.js";

const raw = process.argv.slice(2);
const flags = parseCommonFlags(raw);

function takeFlag(name) {
	const i = raw.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
	if (i < 0) return null;
	const a = raw[i];
	return a.includes("=") ? a.slice(a.indexOf("=") + 1) : raw[i + 1] ?? null;
}

function hasFlag(name) {
	return raw.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
}

const BY = new Set(["role", "text", "label", "placeholder", "testid"]);
const ACTIONS = new Set(["list", "click", "fill", "check", "hover"]);

const by = flags.rest[0];
let query = flags.rest[1];
let action = flags.rest[2] || "list";

// Allow: find text "Load more" click  OR  find role button --name Submit click
if (by === "role" && flags.rest[2] && !ACTIONS.has(flags.rest[2]) && ACTIONS.has(flags.rest[3])) {
	query = flags.rest[1];
	action = flags.rest[3];
}

if (!by || flags.help || !BY.has(by)) {
	console.log("Usage:");
	console.log('  browser-find.js role <role> [list|click|fill|check|hover] [--name "Accessible name"] [--value "…"] [--exact] [--frame main|N|name] [--json]');
	console.log('  browser-find.js text <substring> [list|click|fill|check|hover] [--value "…"] [--exact] [--frame …] [--json]');
	console.log('  browser-find.js label <label> [list|click|fill] [--value "…"] [--json]');
	console.log('  browser-find.js placeholder <ph> fill --value "…" [--json]');
	console.log("");
	console.log("Use when refs are stale or unknown. Prefer interactive snapshot + ref when available.");
	process.exit(flags.help || !by ? 0 : 1);
}

if (!query) {
	const payload = failure("invalid_argument", `${by} requires a query`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

if (!ACTIONS.has(action)) {
	const payload = failure("invalid_argument", `Unknown action: ${action}`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

const name = takeFlag("name");
const value = takeFlag("value") ?? takeFlag("text") ?? "";
const frameSelector = takeFlag("frame") || "main";
const exact = hasFlag("exact");

if ((action === "fill" || action === "check") && action === "fill" && value === "" && !hasFlag("value")) {
	const payload = failure("invalid_argument", "fill requires --value");
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

try {
	await withBrowser(async (browser) => {
		const { page, target } = await resolvePage(browser, {
			target: flags.target,
			url: flags.url,
			title: flags.title,
			preferResearchState: true,
		});

		const { value: result, frame } = await scopedEvaluate(page, frameSelector, findInPage, {
			by,
			query,
			name,
			action,
			value,
			exact,
			max: 10,
		});

		if (result.error) {
			const exit =
				result.error === "ambiguous" ? EXIT.analysisRequired : EXIT.error;
			const payload = failure(result.error, result.message, {
				target,
				frame,
				matches: result.matches || [],
			});
			if (flags.json) emitJson(payload, exit);
			else {
				console.error(result.message);
				for (const m of result.matches || []) {
					console.error(`  [${m.index}] ${m.role} "${m.name}" <${m.tag}>`);
				}
			}
			process.exit(exit);
		}

		if (action !== "list") {
			await waitForStableDom(page, 3000).catch(() => {});
		}
		const latest = await describePage(page);
		const payload = success("find", { ...result, frame }, { target: latest });
		if (flags.json) emitJson(payload, EXIT.ok);
		else if (action === "list") {
			console.log(`Found ${result.count} match(es) for ${by} "${query}"`);
			for (const m of result.matches) {
				console.log(`  [${m.index}] ${m.role} "${m.name}" <${m.tag}>`);
			}
		} else {
			console.log(`${action} via ${by} "${query}" ok`);
			console.log(`URL: ${latest.url}`);
		}
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : error.code || "execution_failed";
	const payload = failure(code, error.message, {
		...(error.extras || {}),
		frames: error.frames,
	});
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(error.message);
	process.exit(EXIT.error);
}

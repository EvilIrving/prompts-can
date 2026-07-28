#!/usr/bin/env node

/**
 * Controlled page actions for research (high-value slice):
 *   click --ref ref_N
 *   scroll-to --ref ref_N
 *   wait --ms 500
 *   hover --ref ref_N
 *
 * Prefer: browser-page interactive → action → browser-research resume / page again.
 * Not a full computer-use agent. Login/captcha still human-assisted.
 */

import {
	withBrowser,
	resolvePage,
	describePage,
	waitForStableDom,
	SessionError,
} from "./lib/session.js";
import { resolveRefInPage, dispatchClick, REF_NAMESPACE } from "./lib/snapshot.js";
import {
	parseCommonFlags,
	success,
	failure,
	emitJson,
	EXIT,
} from "./lib/result.js";

const raw = process.argv.slice(2);
const flags = parseCommonFlags(raw);

function takeFlag(name) {
	const i = raw.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
	if (i < 0) return null;
	const a = raw[i];
	return a.includes("=") ? a.slice(a.indexOf("=") + 1) : raw[i + 1] ?? null;
}

const action = flags.rest[0];
const ref = takeFlag("ref");
const ms = Number(takeFlag("ms") || 500);

const ACTIONS = new Set(["click", "scroll-to", "scroll_to", "wait", "hover"]);

if (!action || flags.help || !ACTIONS.has(action)) {
	console.log("Usage:");
	console.log("  browser-action.js click --ref ref_N [--target <id>] [--json]");
	console.log("  browser-action.js scroll-to --ref ref_N [--target <id>] [--json]");
	console.log("  browser-action.js hover --ref ref_N [--target <id>] [--json]");
	console.log("  browser-action.js wait [--ms 500] [--target <id>] [--json]");
	console.log("");
	console.log("Typical flow:");
	console.log("  browser-page.js interactive --json");
	console.log("  browser-action.js click --ref ref_12 --json");
	console.log("  browser-research.js resume --json");
	process.exit(flags.help || !action ? 0 : 1);
}

const normalized = action === "scroll_to" ? "scroll-to" : action;

if (["click", "scroll-to", "hover"].includes(normalized) && !ref) {
	const payload = failure("invalid_argument", `${normalized} requires --ref`);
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

		if (normalized === "wait") {
			await new Promise((r) => setTimeout(r, Math.min(Math.max(ms, 0), 15000)));
			await waitForStableDom(page, 3000).catch(() => {});
			const latest = await describePage(page);
			const payload = success("action", { action: "wait", ms }, { target: latest });
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Waited ${ms}ms [${latest.url}]`);
			return;
		}

		// Ensure registry exists (user must have snapshotted, but give clear error)
		const hasReg = await page.evaluate((ns) => Boolean(window[ns]?.map), REF_NAMESPACE);
		if (!hasReg) {
			const payload = failure(
				"stale_ref",
				"No ref registry on this page. Run: browser-page.js interactive first.",
				{ target, retryable: false },
			);
			if (flags.json) emitJson(payload, EXIT.error);
			else console.error(payload.error.message);
			process.exit(EXIT.error);
		}

		const resolved = await page.evaluate(resolveRefInPage, ref);
		if (resolved.error) {
			const payload = failure(resolved.error, resolved.message, {
				target,
				retryable: false,
			});
			if (flags.json) emitJson(payload, EXIT.error);
			else console.error(resolved.message);
			process.exit(EXIT.error);
		}

		if (normalized === "scroll-to") {
			// resolveRefInPage already scrolled into view
			const latest = await describePage(page);
			const payload = success(
				"action",
				{
					action: "scroll-to",
					ref,
					tag: resolved.tag,
					x: resolved.x,
					y: resolved.y,
				},
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Scrolled to ${ref} (${resolved.tag}) @ ${Math.round(resolved.x)},${Math.round(resolved.y)}`);
			return;
		}

		if (normalized === "hover") {
			const client = await page.createCDPSession();
			try {
				await client.send("Input.dispatchMouseEvent", {
					type: "mouseMoved",
					x: resolved.x,
					y: resolved.y,
				});
			} finally {
				await client.detach().catch(() => {});
			}
			const latest = await describePage(page);
			const payload = success(
				"action",
				{ action: "hover", ref, tag: resolved.tag, x: resolved.x, y: resolved.y },
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Hovered ${ref} (${resolved.tag})`);
			return;
		}

		// click via CDP mouse events (better than element.click for real UIs)
		await dispatchClick(page, resolved.x, resolved.y, { button: "left", clickCount: 1 });
		await waitForStableDom(page, 4000).catch(() => {});
		const latest = await describePage(page);
		const payload = success(
			"action",
			{
				action: "click",
				ref,
				tag: resolved.tag,
				x: resolved.x,
				y: resolved.y,
			},
			{ target: latest },
		);
		if (flags.json) emitJson(payload, EXIT.ok);
		else {
			console.log(`Clicked ${ref} (${resolved.tag})`);
			console.log(`URL: ${latest.url}`);
			if (latest.id) console.log(`TARGET: ${latest.id}`);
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

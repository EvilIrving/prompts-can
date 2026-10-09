#!/usr/bin/env node

/**
 * Controlled page actions for research:
 *   click | hover | scroll-to | fill | type | select | check | press | wait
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
import {
	resolveRefInPage,
	mutateRefInPage,
	dispatchClick,
	dispatchKey,
	normalizeKey,
	buildSnapshotInPage,
	REF_NAMESPACE,
} from "./lib/snapshot.js";
import { scopedEvaluate } from "./lib/frames.js";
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

function hasFlag(name) {
	return raw.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
}

const action = flags.rest[0];
const ref = takeFlag("ref");
const value = takeFlag("value") ?? takeFlag("text");
const key = takeFlag("key");
const snapshotId = takeFlag("snapshot") || takeFlag("snapshot-id");
const frameSelector = takeFlag("frame") || "main";
const ms = Number(takeFlag("ms") || 500);
const waitText = takeFlag("text");
const waitUrl = takeFlag("url-pattern") || (action === "wait" ? takeFlag("url") : null);
const waitLoad = takeFlag("load");
const waitFn = takeFlag("fn");
const resnapshot = hasFlag("resnapshot") || hasFlag("snapshot-after");
const forceClick = hasFlag("force");

const ACTIONS = new Set([
	"click",
	"scroll-to",
	"scroll_to",
	"wait",
	"hover",
	"fill",
	"type",
	"select",
	"check",
	"press",
]);

if (!action || flags.help || !ACTIONS.has(action)) {
	console.log("Usage:");
	console.log("  browser-action.js click --ref ref_N [--frame main|N|name] [--snapshot snap_…] [--force] [--resnapshot] [--json]");
	console.log("  browser-action.js hover --ref ref_N [--frame …] [--snapshot snap_…] [--json]");
	console.log("  browser-action.js scroll-to --ref ref_N [--frame …] [--json]");
	console.log("  browser-action.js fill --ref ref_N --value \"text\" [--frame …] [--snapshot snap_…] [--resnapshot] [--json]");
	console.log("  browser-action.js type --ref ref_N --text \"text\" [--frame …] [--resnapshot] [--json]");
	console.log("  browser-action.js select --ref ref_N --value \"label-or-value\" [--frame …] [--resnapshot] [--json]");
	console.log("  browser-action.js check --ref ref_N [--value true|false] [--frame …] [--resnapshot] [--json]");
	console.log("  browser-action.js press --key Enter [--ref ref_N] [--frame …] [--json]");
	console.log("  browser-action.js wait [--ms 500] [--text \"…\"] [--url-pattern \"**/x\"] [--load load|domcontentloaded|networkidle] [--fn \"js\"] [--json]");
	console.log("");
	console.log("Typical flow:");
	console.log("  browser-page.js interactive --json");
	console.log("  browser-action.js fill --ref ref_12 --value \"query\" --resnapshot --json");
	console.log("  browser-action.js click --ref ref_15 --json");
	console.log("  browser-research.js resume --json");
	process.exit(flags.help || !action ? 0 : 1);
}

const normalized = action === "scroll_to" ? "scroll-to" : action;

const REF_ACTIONS = new Set(["click", "scroll-to", "hover", "fill", "type", "select", "check"]);
if (REF_ACTIONS.has(normalized) && !ref) {
	const payload = failure("invalid_argument", `${normalized} requires --ref`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

if ((normalized === "fill" || normalized === "select") && value == null) {
	const payload = failure("invalid_argument", `${normalized} requires --value`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

if (normalized === "type" && value == null) {
	const payload = failure("invalid_argument", "type requires --text");
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

if (normalized === "press" && !key) {
	const payload = failure("invalid_argument", "press requires --key");
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

async function maybeResnapshot(page) {
	if (!resnapshot) return null;
	try {
		const { value } = await scopedEvaluate(page, frameSelector, buildSnapshotInPage, {
			filter: "interactive",
			depth: 12,
			maxChars: 30000,
		});
		return value;
	} catch {
		return null;
	}
}

async function evalScoped(page, fn, arg) {
	const { value, frame } = await scopedEvaluate(page, frameSelector, fn, arg);
	return { value, frame };
}

async function waitForCondition(page) {
	const conditional = Boolean(waitText || waitUrl || waitLoad || waitFn);
	const timeoutMs = Math.min(
		Math.max(Number(takeFlag("timeout") || (conditional ? 10000 : ms) || 10000), 0),
		60000,
	);
	const deadline = Date.now() + timeoutMs;

	if (conditional) {
		while (Date.now() < deadline) {
			if (waitText) {
				const found = await page
					.evaluate((t) => (document.body?.innerText || "").includes(t), waitText)
					.catch(() => false);
				if (found) return { waitedFor: "text", text: waitText, timeoutMs };
			}
			if (waitUrl) {
				const current = page.url();
				const pattern = waitUrl.includes("*")
					? new RegExp("^" + waitUrl.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, ".*").replace(/\*/g, "[^/]*") + "$")
					: null;
				const ok = pattern ? pattern.test(current) : current.includes(waitUrl);
				if (ok) return { waitedFor: "url", url: current, pattern: waitUrl, timeoutMs };
			}
			if (waitFn) {
				const ok = await page.evaluate(`(function(){ try { return Boolean(${waitFn}); } catch { return false; } })()`).catch(() => false);
				if (ok) return { waitedFor: "fn", fn: waitFn, timeoutMs };
			}
			if (waitLoad) {
				const state = await page.evaluate(() => document.readyState).catch(() => "");
				if (waitLoad === "domcontentloaded" && (state === "interactive" || state === "complete")) {
					return { waitedFor: "load", load: waitLoad, timeoutMs };
				}
				if ((waitLoad === "load" || waitLoad === "networkidle") && state === "complete") {
					if (waitLoad === "networkidle") {
						await waitForStableDom(page, 1500).catch(() => {});
					}
					return { waitedFor: "load", load: waitLoad, timeoutMs };
				}
			}
			await new Promise((r) => setTimeout(r, 250));
		}
		throw new SessionError("wait_timeout", `Timed out after ${timeoutMs}ms waiting for condition.`, {
			retryable: true,
			waitText,
			waitUrl,
			waitLoad,
			waitFn,
		});
	}

	const delay = Math.min(Math.max(ms, 0), 30000);
	await new Promise((r) => setTimeout(r, delay));
	await waitForStableDom(page, 3000).catch(() => {});
	return { waitedFor: "ms", ms: delay };
}

try {
	await withBrowser(async (browser) => {
		const { page, target } = await resolvePage(browser, {
			target: flags.target,
			url: normalized === "wait" ? null : flags.url,
			title: flags.title,
			preferResearchState: true,
		});

		if (normalized === "wait") {
			const waited = await waitForCondition(page);
			const latest = await describePage(page);
			const snap = await maybeResnapshot(page);
			const payload = success(
				"action",
				{
					action: "wait",
					...waited,
					snapshotId: snap?.snapshotId || null,
					snapshot: snap?.pageContent || undefined,
				},
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Waited for ${waited.waitedFor} [${latest.url}]`);
			return;
		}

		if (normalized === "press") {
			const keyInfo = normalizeKey(key);
			if (!keyInfo) {
				const payload = failure("invalid_argument", "Invalid --key");
				if (flags.json) emitJson(payload, EXIT.error);
				else console.error(payload.error.message);
				process.exit(EXIT.error);
			}
			if (ref) {
				const { value: resolved } = await evalScoped(page, resolveRefInPage, {
					ref,
					snapshotId,
					checkOcclusion: false,
				});
				if (resolved.error) {
					const payload = failure(resolved.error, resolved.message, { target, snapshotId: resolved.snapshotId });
					if (flags.json) emitJson(payload, EXIT.error);
					else console.error(resolved.message);
					process.exit(EXIT.error);
				}
				await evalScoped(page, (r) => {
					const el = window.__browserToolsRefs?.map?.[r]?.deref();
					if (el && typeof el.focus === "function") el.focus();
				}, ref);
			}
			if (keyInfo.text && keyInfo.text.length === 1 && !["Enter", "Tab", "Escape"].includes(keyInfo.key)) {
				await dispatchKey(page, keyInfo.key, { text: keyInfo.text });
			} else {
				await dispatchKey(page, keyInfo.key, { code: keyInfo.code, keyCode: keyInfo.keyCode });
			}
			await waitForStableDom(page, 2000).catch(() => {});
			const latest = await describePage(page);
			const snap = await maybeResnapshot(page);
			const payload = success(
				"action",
				{
					action: "press",
					key: keyInfo.key,
					ref: ref || null,
					frame: frameSelector,
					snapshotId: snap?.snapshotId || null,
					snapshot: snap?.pageContent || undefined,
				},
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Pressed ${keyInfo.key}`);
			return;
		}

		const { value: hasReg } = await evalScoped(page, (ns) => Boolean(window[ns]?.map), REF_NAMESPACE);
		if (!hasReg) {
			const payload = failure(
				"stale_ref",
				"No ref registry in this frame/page. Run: browser-page.js interactive [--frame …] first.",
				{ target, retryable: false },
			);
			if (flags.json) emitJson(payload, EXIT.error);
			else console.error(payload.error.message);
			process.exit(EXIT.error);
		}

		if (normalized === "fill" || normalized === "select" || normalized === "check") {
			const { value: result, frame } = await evalScoped(page, mutateRefInPage, {
				ref,
				value: value ?? (normalized === "check" ? "true" : ""),
				snapshotId,
				mode: normalized,
			});
			if (result.error) {
				const payload = failure(result.error, result.message, {
					target,
					frame,
					snapshotId: result.snapshotId,
				});
				if (flags.json) emitJson(payload, EXIT.error);
				else console.error(result.message);
				process.exit(EXIT.error);
			}
			await waitForStableDom(page, 2000).catch(() => {});
			const latest = await describePage(page);
			const snap = await maybeResnapshot(page);
			const payload = success(
				"action",
				{
					...result,
					frame,
					snapshotId: snap?.snapshotId || result.snapshotId || null,
					snapshot: snap?.pageContent || undefined,
				},
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`${normalized} ${ref} ok`);
			return;
		}

		if (normalized === "type") {
			const { value: resolved } = await evalScoped(page, resolveRefInPage, {
				ref,
				snapshotId,
				checkOcclusion: false,
			});
			if (resolved.error) {
				const payload = failure(resolved.error, resolved.message, { target, snapshotId: resolved.snapshotId });
				if (flags.json) emitJson(payload, EXIT.error);
				else console.error(resolved.message);
				process.exit(EXIT.error);
			}
			await evalScoped(page, (r) => {
				const el = window.__browserToolsRefs?.map?.[r]?.deref();
				if (el && typeof el.focus === "function") el.focus();
			}, ref);
			await dispatchKey(page, "", { text: String(value) });
			await waitForStableDom(page, 1500).catch(() => {});
			const latest = await describePage(page);
			const snap = await maybeResnapshot(page);
			const payload = success(
				"action",
				{
					action: "type",
					ref,
					length: String(value).length,
					tag: resolved.tag,
					frame: frameSelector,
					snapshotId: snap?.snapshotId || resolved.snapshotId || null,
					snapshot: snap?.pageContent || undefined,
				},
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Typed into ${ref} (${resolved.tag})`);
			return;
		}

		const { value: resolved, frame } = await evalScoped(page, resolveRefInPage, {
			ref,
			snapshotId,
			checkOcclusion: normalized === "click",
		});
		if (resolved.error) {
			const payload = failure(resolved.error, resolved.message, {
				target,
				frame,
				snapshotId: resolved.snapshotId,
				retryable: false,
			});
			if (flags.json) emitJson(payload, EXIT.error);
			else console.error(resolved.message);
			process.exit(EXIT.error);
		}

		if (normalized === "click" && resolved.coveredBy && !forceClick) {
			const cover = resolved.coveredBy;
			const payload = failure(
				"element_covered",
				`Click target ${ref} is covered by ${cover.selector}${cover.name ? ` ("${cover.name}")` : ""}. Dismiss the overlay, then re-run interactive snapshot.`,
				{
					target,
					frame,
					coveredBy: cover,
					ref,
					snapshotId: resolved.snapshotId,
					retryable: true,
				},
			);
			if (flags.json) emitJson(payload, EXIT.analysisRequired);
			else console.error(payload.error.message);
			process.exit(EXIT.analysisRequired);
		}

		if (normalized === "scroll-to") {
			const latest = await describePage(page);
			const payload = success(
				"action",
				{
					action: "scroll-to",
					ref,
					tag: resolved.tag,
					x: resolved.x,
					y: resolved.y,
					frame,
					snapshotId: resolved.snapshotId,
				},
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Scrolled to ${ref} (${resolved.tag}) @ ${Math.round(resolved.x)},${Math.round(resolved.y)}`);
			return;
		}

		const useInFrameClick = frameSelector && frameSelector !== "main";

		if (normalized === "hover") {
			if (useInFrameClick) {
				await evalScoped(page, (r) => {
					const el = window.__browserToolsRefs?.map?.[r]?.deref();
					if (el) el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
				}, ref);
			} else {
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
			}
			const latest = await describePage(page);
			const payload = success(
				"action",
				{
					action: "hover",
					ref,
					tag: resolved.tag,
					x: resolved.x,
					y: resolved.y,
					frame,
					snapshotId: resolved.snapshotId,
				},
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else console.log(`Hovered ${ref} (${resolved.tag})`);
			return;
		}

		if (useInFrameClick) {
			await evalScoped(page, (r) => {
				const el = window.__browserToolsRefs?.map?.[r]?.deref();
				if (el) el.click();
			}, ref);
		} else {
			await dispatchClick(page, resolved.x, resolved.y, { button: "left", clickCount: 1 });
		}
		await waitForStableDom(page, 4000).catch(() => {});
		const latest = await describePage(page);
		const snap = await maybeResnapshot(page);
		const payload = success(
			"action",
			{
				action: "click",
				ref,
				tag: resolved.tag,
				x: resolved.x,
				y: resolved.y,
				frame,
				snapshotId: snap?.snapshotId || resolved.snapshotId || null,
				snapshot: snap?.pageContent || undefined,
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

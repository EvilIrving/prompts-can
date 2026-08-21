#!/usr/bin/env node

/**
 * Page observation modes for research:
 *   interactive — compact role/name/ref tree (for subsequent actions)
 *   text        — fast main text
 *   article     — Readability + markdown (same spirit as research extract)
 */

import { config } from "./lib/config.js";
import {
	withBrowser,
	resolvePage,
	describePage,
	captureOuterHtml,
	SessionError,
} from "./lib/session.js";
import { extractArticle, extractText } from "./lib/extract.js";
import { buildSnapshotInPage } from "./lib/snapshot.js";
import {
	parseCommonFlags,
	success,
	failure,
	emitJson,
	EXIT,
} from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));

// mode can be --mode X or first positional
let mode = null;
const rest = [];
for (let i = 0; i < flags.rest.length; i++) {
	const a = flags.rest[i];
	if (a === "--mode" || a.startsWith("--mode=")) {
		mode = a.includes("=") ? a.slice(a.indexOf("=") + 1) : flags.rest[++i];
	} else if (a === "--depth" || a.startsWith("--depth=")) {
		// handled below via raw argv
	} else {
		rest.push(a);
	}
}
if (!mode && rest[0] && ["interactive", "text", "article"].includes(rest[0])) {
	mode = rest.shift();
}
mode = mode || "interactive";

// depth / max-chars / filter from full argv
const raw = process.argv.slice(2);
function flagNum(name, def) {
	const i = raw.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
	if (i < 0) return def;
	const a = raw[i];
	return Number(a.includes("=") ? a.slice(a.indexOf("=") + 1) : raw[i + 1]);
}
function flagStr(name, def) {
	const i = raw.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
	if (i < 0) return def;
	const a = raw[i];
	return a.includes("=") ? a.slice(a.indexOf("=") + 1) : raw[i + 1];
}

const depth = flagNum("depth", 15);
const maxChars = flagNum("max-chars", config.maxOutputChars);
const filter = flagStr("filter", "interactive"); // interactive | all
const refId = flagStr("ref", null) || flagStr("ref-id", null);

if (flags.help || !["interactive", "text", "article"].includes(mode)) {
	console.log("Usage: browser-page.js [interactive|text|article] [options]");
	console.log("");
	console.log("Modes:");
	console.log("  interactive  Compact role/name/ref tree (default). Use refs with browser-action.js");
	console.log("  text         Fast main text extract");
	console.log("  article      Readability + markdown");
	console.log("");
	console.log("Options:");
	console.log("  --target <id>   --url <prefix>   --title <sub>   --json");
	console.log("  --depth <n>     (interactive, default 15)");
	console.log("  --max-chars <n> (default 50000)");
	console.log("  --filter interactive|all");
	console.log("  --ref <ref_id>  Focus subtree (interactive)");
	process.exit(flags.help ? 0 : 1);
}

try {
	await withBrowser(async (browser) => {
		const { page, target } = await resolvePage(browser, {
			target: flags.target,
			url: flags.url,
			title: flags.title,
			preferResearchState: true,
		});

		const latest = await describePage(page);

		if (mode === "interactive") {
			const snap = await page.evaluate(buildSnapshotInPage, {
				filter,
				depth,
				maxChars,
				refId,
			});
			if (snap.error) {
				const payload = failure("output_too_large", snap.error, {
					target: latest,
					retryable: true,
				});
				// stale ref style
				if (/not found|no longer exists/i.test(snap.error)) {
					payload.error.code = "stale_ref";
				}
				if (flags.json) emitJson(payload, EXIT.error);
				else console.error(snap.error);
				process.exit(EXIT.error);
			}

			const payload = success(
				"page",
				{
					mode: "interactive",
					content: snap.pageContent,
					snapshotId: snap.snapshotId,
					count: snap.count,
					truncated: snap.truncated,
					viewport: snap.viewport,
					filter,
					depth,
				},
				{ target: { ...latest, url: snap.url || latest.url, title: snap.title || latest.title } },
			);

			if (flags.json) emitJson(payload, EXIT.ok);
			else {
				if (snap.snapshotId) console.log(`SNAPSHOT: ${snap.snapshotId}`);
				if (latest.id) console.log(`TARGET: ${latest.id}`);
				console.log(`URL: ${snap.url || latest.url}`);
				console.log("");
				console.log(snap.pageContent || "(empty)");
			}
			return;
		}

		const html = await captureOuterHtml(page);
		const pageUrl = page.url();

		if (mode === "text") {
			const result = extractText(html, pageUrl, { maxChars });
			const payload = success(
				"page",
				{ mode: "text", ...result, url: pageUrl },
				{ target: latest },
			);
			if (flags.json) emitJson(payload, EXIT.ok);
			else {
				console.log(`URL: ${pageUrl}`);
				if (result.title) console.log(`Title: ${result.title}`);
				console.log("");
				console.log(result.content);
			}
			return;
		}

		// article
		const result = extractArticle(html, pageUrl, { maxChars });
		const payload = success(
			"page",
			{ mode: "article", ...result, url: pageUrl },
			{ target: latest },
		);
		if (flags.json) emitJson(payload, EXIT.ok);
		else {
			console.log(`URL: ${pageUrl}`);
			if (result.title) console.log(`Title: ${result.title}`);
			if (result.truncated) console.log(`(truncated to ${maxChars} chars)`);
			console.log("");
			console.log(result.content);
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

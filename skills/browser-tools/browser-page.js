#!/usr/bin/env node

/**
 * Page observation modes for research:
 *   interactive — compact role/name/ref tree (for subsequent actions)
 *   text        — plain main text (no tags)
 *   article     — Readability + markdown (default for "拿内容")
 *   outline     — heading outline for long pages
 *   frames      — list iframe/frames
 *
 * Never emit raw outerHTML/DOM dumps to the agent.
 */

import { config } from "./lib/config.js";
import {
	withBrowser,
	resolvePage,
	describePage,
	captureOuterHtml,
	SessionError,
} from "./lib/session.js";
import { extractArticle, extractText, extractOutline } from "./lib/extract.js";
import { wrapUntrustedContent } from "./lib/content-boundary.js";
import { buildSnapshotInPage } from "./lib/snapshot.js";
import { listFrames, scopedEvaluate } from "./lib/frames.js";
import { writeArtifact, pruneArtifacts } from "./lib/artifact-store.js";
import {
	parseCommonFlags,
	success,
	failure,
	emitJson,
	EXIT,
} from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));
const raw = process.argv.slice(2);

function flagNum(name, def) {
	const i = raw.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
	if (i < 0) return def;
	const a = raw[i];
	return Number(a.includes("=") ? a.slice(a.indexOf("=") + 1) : raw[i + 1]);
}
function flagStr(name, def = null) {
	const i = raw.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
	if (i < 0) return def;
	const a = raw[i];
	return a.includes("=") ? a.slice(a.indexOf("=") + 1) : raw[i + 1];
}
function hasFlag(name) {
	return raw.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
}

let mode = null;
const rest = [];
for (let i = 0; i < flags.rest.length; i++) {
	const a = flags.rest[i];
	if (a === "--mode" || a.startsWith("--mode=")) {
		mode = a.includes("=") ? a.slice(a.indexOf("=") + 1) : flags.rest[++i];
	} else {
		rest.push(a);
	}
}
const MODES = new Set(["interactive", "text", "article", "outline", "frames", "read"]);
if (!mode && rest[0] && MODES.has(rest[0])) {
	mode = rest.shift();
}
mode = mode || "interactive";
if (mode === "read") mode = "article";

const depth = flagNum("depth", 15);
const maxChars = flagNum("max-chars", config.maxOutputChars);
const filter = flagStr("filter", "interactive");
const refId = flagStr("ref", null) || flagStr("ref-id", null);
const frameSelector = flagStr("frame", "main");
const wrap = !hasFlag("no-wrap");
const saveArtifact = hasFlag("save") || hasFlag("artifact");
const sectionFilter = flagStr("section", null) || flagStr("query", null);
// --filter means snapshot filter for interactive; for article/text it means section filter if not interactive|all
const contentFilter =
	sectionFilter ||
	(mode !== "interactive" && filter && filter !== "interactive" && filter !== "all" ? filter : null);

if (flags.help || (!MODES.has(mode) && mode !== "article")) {
	console.log("Usage: browser-page.js [interactive|text|article|outline|frames] [options]");
	console.log("");
	console.log("Modes:");
	console.log("  interactive  Compact role/name/ref tree (for actions)");
	console.log("  article      Readable markdown via Readability (preferred for content)");
	console.log("  text         Plain main text, no HTML tags");
	console.log("  outline      Heading outline for long pages");
	console.log("  frames       List iframes / frames on the page");
	console.log("");
	console.log("Options:");
	console.log("  --target <id>  --url <prefix>  --title <sub>  --json");
	console.log("  --frame main|<index>|frame_N|<name>|<url-substr>");
	console.log("  --depth <n>    --max-chars <n>  --filter interactive|all");
	console.log("  --section <text>   Keep only headings/paragraphs matching text (article/text/outline)");
	console.log("  --ref <ref_id> --no-wrap --save");
	console.log("");
	console.log("Never dumps raw DOM/HTML. Content is plain text or markdown with untrusted markers.");
	console.log("Use --save to write content to a cache artifact path instead of only inlining it.");
	process.exit(flags.help ? 0 : 1);
}

function emitReadable(modeName, result, latest, pageUrl) {
	const humanBody = wrap ? result.wrapped || result.content : result.content;
	let artifact = null;
	if (saveArtifact) {
		artifact = writeArtifact(modeName, humanBody, { ext: "md" });
		pruneArtifacts(40);
	}
	const payload = success(
		"page",
		{
			mode: modeName,
			title: result.title,
			content: saveArtifact ? undefined : result.content,
			wrapped: saveArtifact ? undefined : wrap ? result.wrapped : undefined,
			preview: saveArtifact ? result.content.slice(0, 1200) : undefined,
			artifact,
			source: result.source,
			truncated: result.truncated,
			charCount: result.charCount,
			untrusted: true,
			blockedRawHtml: result.blockedRawHtml || false,
			filter: result.filter || null,
			url: pageUrl,
			frame: frameSelector,
		},
		{ target: latest },
	);
	if (flags.json) emitJson(payload, EXIT.ok);
	else {
		console.log(`URL: ${pageUrl}`);
		if (result.title) console.log(`Title: ${result.title}`);
		if (frameSelector && frameSelector !== "main") console.log(`FRAME: ${frameSelector}`);
		if (result.truncated) console.log(`(truncated to ${maxChars} chars)`);
		if (artifact) console.log(`ARTIFACT: ${artifact.path}`);
		console.log("");
		console.log(saveArtifact ? result.content.slice(0, 1200) + (result.content.length > 1200 ? "\n…" : "") : humanBody);
	}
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

		if (mode === "frames") {
			const frames = listFrames(page);
			const payload = success("page", { mode: "frames", frames }, { target: latest });
			if (flags.json) emitJson(payload, EXIT.ok);
			else {
				for (const f of frames) {
					console.log(
						`${f.id}\t${f.isMain ? "main" : "iframe"}\t${f.name || "-"}\t${f.url || "-"}`,
					);
				}
			}
			return;
		}

		if (mode === "interactive") {
			const snapFilter = filter === "all" ? "all" : "interactive";
			const { value: snap, frame } = await scopedEvaluate(page, frameSelector, buildSnapshotInPage, {
				filter: snapFilter,
				depth,
				maxChars,
				refId,
			});
			if (snap.error) {
				const payload = failure("output_too_large", snap.error, {
					target: latest,
					frame,
					retryable: true,
				});
				if (/not found|no longer exists/i.test(snap.error)) {
					payload.error.code = "stale_ref";
				}
				if (flags.json) emitJson(payload, EXIT.error);
				else console.error(snap.error);
				process.exit(EXIT.error);
			}

			const wrappedTree = wrap
				? wrapUntrustedContent(snap.pageContent || "", {
						maxChars,
						label: "INTERACTIVE_TREE",
					}).text
				: snap.pageContent;

			let artifact = null;
			if (saveArtifact) {
				artifact = writeArtifact("snapshot", wrappedTree || snap.pageContent || "", { ext: "txt" });
				pruneArtifacts(40);
			}

			const payload = success(
				"page",
				{
					mode: "interactive",
					content: saveArtifact ? undefined : snap.pageContent,
					wrapped: saveArtifact ? undefined : wrap ? wrappedTree : undefined,
					preview: saveArtifact ? (snap.pageContent || "").slice(0, 1500) : undefined,
					artifact,
					snapshotId: snap.snapshotId,
					count: snap.count,
					truncated: snap.truncated,
					viewport: snap.viewport,
					filter: snapFilter,
					depth,
					frame,
					untrusted: true,
				},
				{ target: { ...latest, url: snap.url || latest.url, title: snap.title || latest.title } },
			);

			if (flags.json) emitJson(payload, EXIT.ok);
			else {
				if (snap.snapshotId) console.log(`SNAPSHOT: ${snap.snapshotId}`);
				if (latest.id) console.log(`TARGET: ${latest.id}`);
				if (frame && !frame.isMain) console.log(`FRAME: ${frame.id} ${frame.name || frame.url}`);
				if (artifact) console.log(`ARTIFACT: ${artifact.path}`);
				console.log(`URL: ${snap.url || latest.url}`);
				console.log("");
				console.log(
					saveArtifact
						? (snap.pageContent || "").slice(0, 1500) + ((snap.pageContent || "").length > 1500 ? "\n…" : "")
						: wrap
							? wrappedTree
							: snap.pageContent || "(empty)",
				);
			}
			return;
		}

		// Readable content modes: extract from HTML, never return HTML
		let html;
		if (!frameSelector || frameSelector === "main") {
			html = await captureOuterHtml(page);
		} else {
			const { value, frame } = await scopedEvaluate(
				page,
				frameSelector,
				() => document.documentElement.outerHTML,
			);
			html = value;
			if (!html) {
				const payload = failure("frame_empty", "Frame has no document HTML", { frame });
				if (flags.json) emitJson(payload, EXIT.error);
				else console.error(payload.error.message);
				process.exit(EXIT.error);
			}
		}
		const pageUrl = page.url();

		const extractOpts = { maxChars, wrap, filter: contentFilter };
		if (mode === "text") {
			emitReadable("text", extractText(html, pageUrl, extractOpts), latest, pageUrl);
			return;
		}
		if (mode === "outline") {
			emitReadable("outline", extractOutline(html, pageUrl, extractOpts), latest, pageUrl);
			return;
		}

		emitReadable("article", extractArticle(html, pageUrl, extractOpts), latest, pageUrl);
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : error.code || "execution_failed";
	const payload = failure(code, error.message, {
		...(error.extras || {}),
		frames: error.frames,
	});
	if (flags.json) emitJson(payload, EXIT.error);
	else {
		console.error(error.message);
		if (error.extras?.targets) {
			for (const t of error.extras.targets) console.error(`  ${t.id}  ${t.url}`);
		}
		if (error.frames) {
			for (const f of error.frames) console.error(`  ${f.id}  ${f.name || "-"}  ${f.url}`);
		}
	}
	process.exit(EXIT.error);
}

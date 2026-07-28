#!/usr/bin/env node

/**
 * Primary research entry: open/resume/status with barrier detection + article extract.
 * Human-in-the-loop for login/captcha; never bypass paywalls.
 */

import { detectBarrier } from "./lib/barrier-detection.js";
import { config } from "./lib/config.js";
import {
	withBrowser,
	resolvePage,
	getTargetId,
	captureOuterHtml,
	waitForStableDom,
	writeResearchState,
	SessionError,
	listTargets,
} from "./lib/session.js";
import {
	parseCommonFlags,
	failure,
	emitJson,
	EXIT,
	exitForBarrier,
} from "./lib/result.js";
import { extractArticle } from "./lib/extract.js";

const flags = parseCommonFlags(process.argv.slice(2));
let command = flags.rest[0];
let url = flags.rest[1];

if (command?.startsWith("http://") || command?.startsWith("https://")) {
	url = command;
	command = "open";
}

if (!command || flags.help || command === "help") {
	console.log("Usage:");
	console.log("  browser-research.js open <url> [--json] [--target <id>]");
	console.log("  browser-research.js resume [--json] [--target <id>]");
	console.log("  browser-research.js status [--json] [--target <id>]");
	console.log("  browser-research.js <url> [--json]");
	console.log("\nPrimary tool for CDP-backed research when fetch is not enough.");
	console.log("STATUS PAUSED (exit 2): complete login/captcha in Chrome, then resume.");
	console.log("STATUS BLOCKED (exit 3): paywall — do not bypass.");
	process.exit(0);
}

if (!new Set(["open", "resume", "status"]).has(command)) {
	const payload = failure("invalid_argument", `Unknown command: ${command}`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

if (command === "open" && !url) {
	const payload = failure("invalid_argument", "The open command requires a URL.");
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

function emitBarrier(result, pageUrl, targetInfo) {
	const payload = {
		ok: false,
		command: "research",
		status: result.status,
		reason: result.reason,
		url: pageUrl,
		target: targetInfo,
		title: result.title,
		textLength: result.textLength,
		error: {
			code: result.reason === "paywall" ? "page_blocked_paywall" : "page_paused",
			message:
				result.reason === "paywall"
					? "Paywall detected. Do not bypass."
					: `Page requires human action: ${result.reason}. Complete it in Chrome, then run browser-research.js resume`,
			retryable: result.reason !== "paywall",
		},
	};
	const exitCode = exitForBarrier(result.reason);
	if (flags.json) {
		emitJson(payload, exitCode);
	} else if (result.reason === "paywall") {
		console.log(`STATUS: BLOCKED\nREASON: paywall\nURL: ${pageUrl}`);
		console.log("The page is behind a paywall. Do not attempt to bypass it.");
		process.exitCode = exitCode;
	} else {
		console.log(`STATUS: PAUSED\nREASON: ${result.reason}\nURL: ${pageUrl}`);
		console.log("Complete the required action in Chrome, then run: browser-research.js resume");
		if (targetInfo?.id) console.log(`TARGET: ${targetInfo.id}`);
		process.exitCode = exitCode;
	}
}

try {
	await withBrowser(async (browser) => {
		let page;
		let targetInfo;

		if (command === "open") {
			if (flags.target) {
				const resolved = await resolvePage(browser, { target: flags.target });
				page = resolved.page;
				targetInfo = resolved.target;
			} else {
				const targets = await listTargets(browser);
				const blank = targets.find((t) => t.url === "about:blank");
				page = blank?._page || (await browser.newPage());
			}
			await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 }).catch((error) => {
				if (error.name !== "TimeoutError") throw error;
			});
		} else {
			const resolved = await resolvePage(browser, {
				target: flags.target,
				url: flags.url,
				title: flags.title,
				preferResearchState: true,
				allowLastIfSingle: true,
			});
			page = resolved.page;
			targetInfo = resolved.target;
		}

		await page.bringToFront().catch(() => {});
		await waitForStableDom(page);
		const pageUrl = page.url();
		const currentTargetId = await getTargetId(page);
		targetInfo = {
			id: currentTargetId,
			url: pageUrl,
			title: await page.title().catch(() => ""),
			type: "page",
		};
		writeResearchState({
			targetId: currentTargetId,
			url: pageUrl,
			updatedAt: new Date().toISOString(),
		});

		const html = await captureOuterHtml(page);
		const barrier = detectBarrier(html, pageUrl);

		if (command === "status") {
			if (flags.json) {
				emitJson(
					{
						ok: true,
						command: "research",
						status: barrier.status,
						reason: barrier.reason,
						url: pageUrl,
						title: barrier.title,
						textLength: barrier.textLength,
						target: targetInfo,
					},
					EXIT.ok,
				);
			} else {
				console.log(
					`STATUS: ${barrier.status.toUpperCase()}\nREASON: ${barrier.reason || "none"}\nURL: ${pageUrl}`,
				);
				if (targetInfo.id) console.log(`TARGET: ${targetInfo.id}`);
			}
			return;
		}

		if (barrier.status !== "ready") {
			emitBarrier(barrier, pageUrl, targetInfo);
			return;
		}

		const article = extractArticle(html, pageUrl, { maxChars: config.maxOutputChars });

		if (flags.json) {
			emitJson(
				{
					ok: true,
					command: "research",
					status: "ready",
					url: pageUrl,
					title: article.title,
					content: article.content,
					source: article.source,
					truncated: article.truncated,
					target: targetInfo,
				},
				EXIT.ok,
			);
		} else {
			console.log(`URL: ${pageUrl}`);
			if (article.title) console.log(`Title: ${article.title}`);
			if (targetInfo.id) console.log(`TARGET: ${targetInfo.id}`);
			if (article.truncated) console.log(`(truncated to ${config.maxOutputChars} chars)`);
			console.log("");
			console.log(article.content);
		}
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : "execution_failed";
	const payload = failure(code, error.message, {
		...(error.extras || {}),
		retryable: error.retryable,
	});
	if (flags.json) emitJson(payload, EXIT.error);
	else {
		console.error(error.message);
		if (error.extras?.targets) {
			for (const t of error.extras.targets) console.error(`  ${t.id}  ${t.url}`);
		}
	}
	process.exit(EXIT.error);
}

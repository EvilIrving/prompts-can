#!/usr/bin/env node

/**
 * Page health + best-effort console/error signals.
 * Historical console buffer is not available without prior CDP hooks;
 * this reports live page health useful when research returns an empty shell.
 */

import {
	withBrowser,
	resolvePage,
	describePage,
	SessionError,
} from "./lib/session.js";
import { sanitize } from "./lib/sanitize.js";
import { parseCommonFlags, success, failure, emitJson, EXIT } from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));

if (flags.help) {
	console.log("Usage: browser-console.js [--json]");
	console.log("Reports page health signals for empty-shell diagnosis.");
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

		const health = await page.evaluate(() => {
			const text = (document.body?.innerText || "").replace(/\s+/g, " ").trim();
			const article = document.querySelector("article, main, [role='main']");
			return {
				readyState: document.readyState,
				title: document.title || "",
				url: location.href,
				bodyTextLength: text.length,
				articleTextLength: (article?.innerText || "").replace(/\s+/g, " ").trim().length,
				scriptCount: document.scripts.length,
				iframeCount: document.querySelectorAll("iframe").length,
				passwordFields: document.querySelectorAll("input[type='password']").length,
				dialogs: document.querySelectorAll("dialog, [role='dialog'], [aria-modal='true']").length,
				hasRecaptcha: Boolean(
					document.querySelector("iframe[src*='recaptcha'], iframe[src*='captcha'], [data-sitekey]"),
				),
			};
		});

		const recentErrors = [];
		const client = await page.createCDPSession();
		try {
			await client.send("Runtime.enable");
			client.on("Runtime.exceptionThrown", (evt) => {
				const desc = evt.exceptionDetails?.exception?.description || evt.exceptionDetails?.text;
				if (desc) recentErrors.push(String(desc).slice(0, 400));
			});
			await new Promise((r) => setTimeout(r, 150));
		} catch {
			/* ignore */
		} finally {
			await client.detach().catch(() => {});
		}

		const hints = [];
		if (health.bodyTextLength < 40) hints.push("Body text is very short — may be empty shell, blocked, or still loading.");
		if (health.passwordFields > 0) hints.push("Password field present — likely needs login (HITL).");
		if (health.hasRecaptcha) hints.push("Captcha/challenge markers present — pause for human verification.");
		if (health.dialogs > 0) hints.push("Modal/dialog present — try interactive snapshot and dismiss safe controls.");
		if (health.iframeCount > 0) hints.push("Page has iframes — use page frames + --frame if content is inside one.");

		const latest = await describePage(page);
		const payload = success(
			"console",
			sanitize(
				{
					health,
					recentErrors: recentErrors.slice(0, 10),
					hints,
					note: "Best-effort health check. For full console/network traces use chrome-devtools-mcp.",
				},
				{ maxArrayItems: 20, maxString: 400 },
			),
			{ target: latest },
		);
		if (flags.json) emitJson(payload, EXIT.ok);
		else {
			console.log(`URL: ${health.url}`);
			console.log(`readyState=${health.readyState} bodyChars=${health.bodyTextLength} articleChars=${health.articleTextLength}`);
			console.log(`scripts=${health.scriptCount} iframes=${health.iframeCount} dialogs=${health.dialogs}`);
			for (const h of hints) console.log(`HINT: ${h}`);
			for (const e of recentErrors.slice(0, 5)) console.log(`ERROR: ${e}`);
			if (!hints.length && !recentErrors.length) console.log("(no obvious health problems)");
		}
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : "execution_failed";
	const payload = failure(code, error.message, error.extras || {});
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(error.message);
	process.exit(EXIT.error);
}

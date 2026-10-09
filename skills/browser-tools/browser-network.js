#!/usr/bin/env node

/**
 * Thin network/resource snapshot for diagnosing empty shells.
 * Uses Performance resource entries already in the page (no prior CDP hook required).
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
const raw = process.argv.slice(2);

function takeFlag(name, fallback = null) {
	const i = raw.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
	if (i < 0) return fallback;
	const a = raw[i];
	return a.includes("=") ? a.slice(a.indexOf("=") + 1) : raw[i + 1] ?? fallback;
}

if (flags.help) {
	console.log("Usage: browser-network.js [--type xhr|fetch|script|all] [--status 2xx|4xx|5xx|fail] [--limit 40] [--json]");
	console.log("Lists recent Performance resource entries from the current page.");
	process.exit(0);
}

const typeFilter = (takeFlag("type", "all") || "all").toLowerCase();
const statusFilter = (takeFlag("status", "all") || "all").toLowerCase();
const limit = Math.min(Math.max(Number(takeFlag("limit", 40)) || 40, 1), 100);

try {
	await withBrowser(async (browser) => {
		const { page, target } = await resolvePage(browser, {
			target: flags.target,
			url: flags.url,
			title: flags.title,
			preferResearchState: true,
		});

		const entries = await page.evaluate((lim) => {
			const list = performance.getEntriesByType("resource") || [];
			return list.slice(-Math.max(lim * 3, lim)).map((e) => ({
				name: String(e.name || "").slice(0, 300),
				type: e.initiatorType || "",
				duration: Math.round(e.duration || 0),
				transferSize: e.transferSize || 0,
				encodedBodySize: e.encodedBodySize || 0,
			}));
		}, limit);

		// Augment with document + navigation timing
		const nav = await page.evaluate(() => {
			const n = performance.getEntriesByType("navigation")[0];
			if (!n) return null;
			return {
				type: "navigation",
				name: location.href,
				domContentLoaded: Math.round(n.domContentLoadedEventEnd || 0),
				load: Math.round(n.loadEventEnd || 0),
				responseStatus: n.responseStatus || null,
			};
		});

		let filtered = entries;
		if (typeFilter !== "all") {
			const aliases = {
				xhr: ["xmlhttprequest", "xhr"],
				fetch: ["fetch"],
				script: ["script"],
				css: ["link", "css"],
				img: ["img", "image", "css"],
			};
			const allow = new Set(aliases[typeFilter] || [typeFilter]);
			filtered = filtered.filter((e) => allow.has(String(e.type).toLowerCase()));
		}

		// status filter is best-effort: Performance API often lacks HTTP status.
		// Flag zero-size transfers as potential failures when asking for fail/4xx/5xx.
		if (statusFilter === "fail" || statusFilter === "4xx" || statusFilter === "5xx") {
			filtered = filtered.filter((e) => e.transferSize === 0 && e.encodedBodySize === 0 && e.duration > 0);
		} else if (statusFilter === "2xx") {
			filtered = filtered.filter((e) => e.transferSize > 0 || e.encodedBodySize > 0);
		}

		filtered = filtered.slice(-limit);
		const latest = await describePage(page);
		const data = sanitize(
			{ navigation: nav, resources: filtered, count: filtered.length },
			{ maxArrayItems: limit, maxString: 300 },
		);

		const payload = success(
			"network",
			{
				...data,
				note: "Thin Performance snapshot. Status codes are limited; use chrome-devtools-mcp for full HAR/CDP network.",
			},
			{ target: latest },
		);
		if (flags.json) emitJson(payload, EXIT.ok);
		else {
			if (nav) console.log(`NAV ${nav.responseStatus || "-"} load=${nav.load}ms ${nav.name}`);
			if (!filtered.length) console.log("(no matching resource entries)");
			for (const e of filtered) {
				console.log(`${e.type || "?"}\t${e.duration}ms\t${e.transferSize}B\t${e.name}`);
			}
		}
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : "execution_failed";
	const payload = failure(code, error.message, error.extras || {});
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(error.message);
	process.exit(EXIT.error);
}

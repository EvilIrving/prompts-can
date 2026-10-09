import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { config } from "./config.js";

/**
 * Shared CDP session helpers: connect, list targets, resolve page, disconnect.
 * Never use pages().at(-1) as a silent default when multiple tabs exist.
 */

export class SessionError extends Error {
	constructor(code, message, extras = {}) {
		super(message);
		this.name = "SessionError";
		this.code = code;
		this.extras = extras;
		this.retryable = Boolean(extras.retryable);
	}
}

export async function connectBrowser(options = {}) {
	const browserURL = options.browserURL || config.browserURL;
	const timeoutMs = options.timeoutMs ?? config.connectTimeoutMs;

	// Prefer /json/version websocket for robustness (ai-digest pattern).
	let browserWSEndpoint;
	{
		const controller = new AbortController();
		const fetchTimer = setTimeout(() => controller.abort(), timeoutMs);
		try {
			const res = await fetch(`${browserURL.replace(/\/$/, "")}/json/version`, {
				signal: controller.signal,
			});
			if (res.ok) {
				const json = await res.json();
				browserWSEndpoint = json.webSocketDebuggerUrl;
			}
		} catch {
			// fall through to browserURL connect
		} finally {
			clearTimeout(fetchTimer);
		}
	}

	const connectPromise = browserWSEndpoint
		? puppeteer.connect({ browserWSEndpoint, defaultViewport: null })
		: puppeteer.connect({ browserURL, defaultViewport: null });

	let connectTimer;
	try {
		return await Promise.race([
			connectPromise,
			new Promise((_, reject) => {
				connectTimer = setTimeout(
					() => reject(new Error(`connect timeout after ${timeoutMs}ms`)),
					timeoutMs,
				);
			}),
		]);
	} catch (error) {
		throw new SessionError(
			"browser_unavailable",
			`Could not connect to Chrome at ${browserURL}: ${error.message}. Run browser-start.js first (persistent profile by default; --fresh for a clean session).`,
			{ retryable: true },
		);
	} finally {
		clearTimeout(connectTimer);
	}
}

export async function disconnectBrowser(browser) {
	if (!browser) return;
	try {
		await browser.disconnect();
	} catch {
		/* ignore */
	}
}

/** Run work with guaranteed disconnect. */
export async function withBrowser(fn, options = {}) {
	const browser = await connectBrowser(options);
	try {
		return await fn(browser);
	} finally {
		await disconnectBrowser(browser);
	}
}

export async function getTargetId(page) {
	const client = await page.createCDPSession();
	try {
		const { targetInfo } = await client.send("Target.getTargetInfo");
		return targetInfo.targetId;
	} finally {
		await client.detach().catch(() => {});
	}
}

export async function describePage(page) {
	let url = "";
	let title = "";
	let id = null;
	try {
		url = page.url();
	} catch {
		url = "(dead)";
	}
	try {
		title = await page.title();
	} catch {
		title = "";
	}
	try {
		id = await getTargetId(page);
	} catch {
		id = null;
	}
	return { id, url, title, type: "page" };
}

export async function listTargets(browser) {
	const pages = await browser.pages();
	const targets = [];
	for (const page of pages) {
		const info = await describePage(page);
		if (info.url.startsWith("devtools://")) continue;
		targets.push({ ...info, _page: page });
	}
	return targets;
}

export function readResearchState() {
	try {
		return JSON.parse(fs.readFileSync(config.researchStateFile, "utf8"));
	} catch {
		return null;
	}
}

export function writeResearchState(state) {
	fs.mkdirSync(path.dirname(config.researchStateFile), { recursive: true });
	fs.writeFileSync(config.researchStateFile, `${JSON.stringify(state, null, 2)}\n`, {
		mode: 0o600,
	});
}

/**
 * Resolve a page from selector options.
 * @param {import('puppeteer-core').Browser} browser
 * @param {{ target?: string|null, url?: string|null, title?: string|null, preferResearchState?: boolean, allowLastIfSingle?: boolean }} selector
 */
export async function resolvePage(browser, selector = {}) {
	const {
		target = null,
		url = null,
		title = null,
		preferResearchState = false,
		allowLastIfSingle = true,
	} = selector;

	const targets = await listTargets(browser);

	if (target) {
		const match = targets.find((t) => t.id === target);
		if (!match) {
			throw new SessionError("target_not_found", `No page matched target ${target}`, {
				targets: publicTargets(targets),
			});
		}
		return { page: match._page, target: publicTarget(match), all: publicTargets(targets) };
	}

	if (url) {
		const matches = targets.filter(
			(t) => t.url === url || t.url.startsWith(url) || t.url.includes(url),
		);
		if (matches.length === 1) {
			return {
				page: matches[0]._page,
				target: publicTarget(matches[0]),
				all: publicTargets(targets),
			};
		}
		if (matches.length === 0) {
			throw new SessionError("target_not_found", `No page matched url filter: ${url}`, {
				targets: publicTargets(targets),
			});
		}
		throw new SessionError("target_ambiguous", `Multiple pages matched url filter: ${url}`, {
			targets: publicTargets(matches),
		});
	}

	if (title) {
		const matches = targets.filter((t) => (t.title || "").includes(title));
		if (matches.length === 1) {
			return {
				page: matches[0]._page,
				target: publicTarget(matches[0]),
				all: publicTargets(targets),
			};
		}
		if (matches.length === 0) {
			throw new SessionError("target_not_found", `No page matched title filter: ${title}`, {
				targets: publicTargets(targets),
			});
		}
		throw new SessionError("target_ambiguous", `Multiple pages matched title filter: ${title}`, {
			targets: publicTargets(matches),
		});
	}

	if (preferResearchState) {
		const state = readResearchState();
		const bind = (match) => {
			const targetInfo = publicTarget(match);
			// Keep session pinned to the live tab we actually bound (URL may change after nav).
			writeResearchState({
				...(state || {}),
				targetId: targetInfo.id,
				url: targetInfo.url,
				updatedAt: new Date().toISOString(),
			});
			return {
				page: match._page,
				target: targetInfo,
				all: publicTargets(targets),
			};
		};
		// targetId is source of truth — keep it across in-tab navigations.
		if (state?.targetId) {
			const match = targets.find((t) => t.id === state.targetId);
			if (match) return bind(match);
		}
		// Fall back: locate by last research URL when target id is gone.
		if (state?.url) {
			const byUrl = targets.filter(
				(t) =>
					t.url === state.url ||
					t.url.startsWith(state.url) ||
					state.url.startsWith(t.url) ||
					urlsLooselyRelated(t.url, state.url),
			);
			if (byUrl.length === 1) return bind(byUrl[0]);
		}
	}

	const usable = targets.filter(
		(t) =>
			t.url &&
			t.url !== "about:blank" &&
			!t.url.startsWith("chrome://") &&
			!t.url.startsWith("chrome-extension://") &&
			!t.url.startsWith("devtools://"),
	);
	const pool = usable.length > 0 ? usable : targets;

	if (pool.length === 0) {
		throw new SessionError("target_not_found", "No page targets available", { targets: [] });
	}

	if (pool.length === 1 && allowLastIfSingle) {
		return {
			page: pool[0]._page,
			target: publicTarget(pool[0]),
			all: publicTargets(targets),
		};
	}

	if (pool.length > 1) {
		throw new SessionError(
			"target_ambiguous",
			"Multiple tabs open; pass --target <id> (from browser-tabs.js list) or --url <prefix>",
			{ targets: publicTargets(pool) },
		);
	}

	return {
		page: pool[0]._page,
		target: publicTarget(pool[0]),
		all: publicTargets(targets),
	};
}

function urlsLooselyRelated(a, b) {
	try {
		const ua = new URL(a);
		const ub = new URL(b);
		if (ua.origin !== ub.origin) return false;
		// Same path prefix (ignore hash/query drift)
		const pa = ua.pathname.replace(/\/$/, "") || "/";
		const pb = ub.pathname.replace(/\/$/, "") || "/";
		return pa === pb || pa.startsWith(pb) || pb.startsWith(pa);
	} catch {
		return false;
	}
}

function publicTarget(t) {
	return { id: t.id, url: t.url, title: t.title, type: t.type || "page" };
}

function publicTargets(list) {
	return list.map(publicTarget);
}

export async function captureOuterHtml(page) {
	const client = await page.createCDPSession();
	try {
		const { root } = await client.send("DOM.getDocument", { depth: -1, pierce: true });
		const { outerHTML } = await client.send("DOM.getOuterHTML", { nodeId: root.nodeId });
		return outerHTML;
	} finally {
		await client.detach().catch(() => {});
	}
}

export async function waitForStableDom(page, timeoutMs = 8000) {
	const deadline = Date.now() + timeoutMs;
	let previous = "";
	let stableCount = 0;
	while (Date.now() < deadline) {
		const snapshot = await page
			.evaluate(
				() =>
					`${document.readyState}:${document.body?.innerText.length || 0}:${document.body?.childElementCount || 0}`,
			)
			.catch(() => "");
		if (snapshot && snapshot === previous) stableCount += 1;
		else stableCount = 0;
		if (stableCount >= 2) return;
		previous = snapshot;
		await new Promise((r) => setTimeout(r, 500));
	}
}

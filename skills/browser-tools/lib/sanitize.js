import { config } from "./config.js";

const SENSITIVE_KEY =
	/password|token|secret|api[_-]?key|auth|credential|private[_-]?key|access[_-]?key|bearer|oauth|session/i;

/**
 * Sanitize values before they reach model context.
 * Inspired by Claude-in-Chrome output hygiene (independent reimplementation).
 */
export function sanitize(value, options = {}) {
	const maxDepth = options.maxDepth ?? config.maxEvalDepth;
	const maxArray = options.maxArrayItems ?? config.maxEvalArrayItems;
	const maxChars = options.maxChars ?? config.maxOutputChars;
	const maxString = options.maxString ?? 1000;

	function walk(v, depth) {
		if (depth > maxDepth) return "[TRUNCATED: Max depth exceeded]";

		if (typeof v === "string") {
			if (v.includes("=") && (v.includes(";") || v.includes("&"))) {
				return "[BLOCKED: Cookie/query string data]";
			}
			if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v)) {
				return "[BLOCKED: JWT token]";
			}
			if (/^[A-Za-z0-9+/]{20,}={0,2}$/.test(v) && v.length >= 40) {
				return "[BLOCKED: Base64 encoded data]";
			}
			if (/^[a-f0-9]{32,}$/i.test(v)) {
				return "[BLOCKED: Hex credential]";
			}
			if (v.length > maxString) return `${v.slice(0, maxString)}[TRUNCATED]`;
			return v;
		}

		if (v === null || v === undefined) return v;
		if (typeof v === "number" || typeof v === "boolean") return v;

		if (Array.isArray(v)) {
			const items = v.slice(0, maxArray).map((item) => walk(item, depth + 1));
			if (v.length > maxArray) items.push(`[TRUNCATED: ${v.length - maxArray} more items]`);
			return items;
		}

		if (typeof v === "object") {
			// DOM-like / function descriptions
			if (typeof v === "function") return "[Function]";
			const out = {};
			for (const [key, child] of Object.entries(v)) {
				if (SENSITIVE_KEY.test(key) || key === "cookie" || key === "cookies") {
					out[key] = "[BLOCKED: Sensitive key]";
				} else {
					out[key] = walk(child, depth + 1);
				}
			}
			return out;
		}

		return String(v);
	}

	let result = walk(value, 0);
	let serialized = typeof result === "string" ? result : JSON.stringify(result);
	if (serialized && serialized.length > maxChars) {
		if (typeof result === "string") {
			result = `${result.slice(0, maxChars)}[TRUNCATED: output exceeds ${maxChars} chars]`;
		} else {
			result = {
				truncated: true,
				message: `Output exceeds ${maxChars} characters`,
				preview: serialized.slice(0, Math.min(2000, maxChars)),
			};
		}
	}
	return result;
}

export function redactCookie(cookie, includeValue = false) {
	const base = {
		name: cookie.name,
		domain: cookie.domain,
		path: cookie.path,
		expires: cookie.expires,
		httpOnly: cookie.httpOnly,
		secure: cookie.secure,
		sameSite: cookie.sameSite,
	};
	if (includeValue) base.value = cookie.value;
	else base.value = "[redacted]";
	return base;
}

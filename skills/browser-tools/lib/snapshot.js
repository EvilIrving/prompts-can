/**
 * Interactive page snapshot + temporary ref registry.
 * Independent implementation inspired by accessibility-tree patterns
 * (role/name/ref, budgets, sensitive redaction) — not a copy of proprietary code.
 *
 * Functions passed to page.evaluate MUST be self-contained (no module closures).
 */

export const REF_NAMESPACE = "__browserToolsRefs";
export const SNAPSHOT_META = "__browserToolsSnapshotMeta";

/**
 * Injected into the page. Self-contained for puppeteer serialization.
 * @param {{ filter?: string, depth?: number, maxChars?: number, maxElements?: number, refId?: string|null }} options
 */
export function buildSnapshotInPage(options = {}) {
	const NS = "__browserToolsRefs";
	const META = "__browserToolsSnapshotMeta";
	const filter = options.filter || "interactive";
	const depth = options.depth ?? 15;
	const maxChars = options.maxChars ?? 50000;
	const maxElements = options.maxElements ?? 10000;
	const rootRef = options.refId || null;

	if (!window[NS]) {
		window[NS] = { map: Object.create(null), reverse: new WeakMap(), counter: 0 };
	}
	const reg = window[NS];

	for (const key of Object.keys(reg.map)) {
		const wr = reg.map[key];
		if (!wr || !wr.deref()) delete reg.map[key];
	}

	function roleOf(el) {
		const explicit = el.getAttribute("role");
		if (explicit) return explicit;
		const tag = el.tagName.toLowerCase();
		const type = (el.getAttribute("type") || "").toLowerCase();
		if (tag === "input") {
			if (type === "submit" || type === "button" || type === "image" || type === "reset") return "button";
			if (type === "checkbox") return "checkbox";
			if (type === "radio") return "radio";
			if (type === "file") return "button";
			return "textbox";
		}
		const map = {
			a: "link",
			button: "button",
			select: "combobox",
			textarea: "textbox",
			img: "image",
			nav: "navigation",
			main: "main",
			header: "banner",
			footer: "contentinfo",
			section: "region",
			article: "article",
			aside: "complementary",
			form: "form",
			table: "table",
			ul: "list",
			ol: "list",
			li: "listitem",
			label: "label",
			h1: "heading",
			h2: "heading",
			h3: "heading",
			h4: "heading",
			h5: "heading",
			h6: "heading",
			summary: "button",
			details: "group",
		};
		return map[tag] || "generic";
	}

	function isSensitive(el) {
		const type = (el.getAttribute("type") || "").toLowerCase();
		if (type === "password" || type === "hidden") return true;
		const ac = (el.getAttribute("autocomplete") || "").toLowerCase();
		return ["current-password", "new-password", "one-time-code", "cc-number", "cc-csc", "cc-exp"].some((k) =>
			ac.includes(k),
		);
	}

	function directText(el) {
		let t = "";
		for (const n of el.childNodes) {
			if (n.nodeType === Node.TEXT_NODE) t += n.textContent;
		}
		return t.trim();
	}

	function accessibleName(el) {
		const tag = el.tagName.toLowerCase();
		if (isSensitive(el)) {
			const aria = el.getAttribute("aria-label");
			if (aria && aria.trim()) return aria.trim().slice(0, 100);
			return el.value ? "[value redacted]" : "";
		}
		if (tag === "select") {
			const sel = el.querySelector("option[selected]") || (el.options && el.options[el.selectedIndex]);
			if (sel && sel.textContent) return sel.textContent.trim().slice(0, 100);
		}
		for (const attr of ["aria-label", "placeholder", "title", "alt"]) {
			const v = el.getAttribute(attr);
			if (v && v.trim()) return v.trim().slice(0, 100);
		}
		if (el.id) {
			const esc = window.CSS && CSS.escape ? CSS.escape(el.id) : el.id.replace(/"/g, '\\"');
			const lab = document.querySelector('label[for="' + esc + '"]');
			if (lab) {
				const t = directText(lab) || (lab.textContent && lab.textContent.trim());
				if (t) return t.slice(0, 100);
			}
		}
		if (tag === "input") {
			const type = (el.getAttribute("type") || "").toLowerCase();
			const val = el.getAttribute("value") || el.value;
			if (type === "submit" && val && String(val).trim()) return String(val).trim().slice(0, 100);
			if (val && String(val).length < 50 && String(val).trim()) return String(val).trim();
		}
		if (tag === "button" || tag === "a" || tag === "summary") {
			const t = directText(el);
			if (t) return t.slice(0, 100);
		}
		if (/^h[1-6]$/.test(tag)) {
			const t = el.textContent && el.textContent.trim();
			if (t) return t.slice(0, 100);
		}
		const t = directText(el);
		if (t && t.length >= 3) return t.length > 100 ? t.slice(0, 100) + "..." : t;
		return "";
	}

	function isVisible(el) {
		const st = window.getComputedStyle(el);
		if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") return false;
		if (el.offsetWidth === 0 && el.offsetHeight === 0) return false;
		return true;
	}

	function isInteractive(el) {
		const tag = el.tagName.toLowerCase();
		if (["a", "button", "input", "select", "textarea", "summary", "details"].includes(tag)) return true;
		if (el.getAttribute("onclick") != null) return true;
		if (el.getAttribute("tabindex") != null) return true;
		if (el.getAttribute("contenteditable") === "true") return true;
		const role = el.getAttribute("role");
		if (
			role &&
			["button", "link", "tab", "menuitem", "option", "checkbox", "radio", "textbox", "combobox", "switch"].includes(
				role,
			)
		) {
			return true;
		}
		return false;
	}

	function isStructural(el) {
		const tag = el.tagName.toLowerCase();
		if (
			["h1", "h2", "h3", "h4", "h5", "h6", "nav", "main", "header", "footer", "section", "article", "aside", "form"].includes(
				tag,
			)
		) {
			return true;
		}
		return el.getAttribute("role") != null;
	}

	function shouldInclude(el, opts) {
		const tag = el.tagName.toLowerCase();
		if (["script", "style", "meta", "link", "title", "noscript"].includes(tag)) return false;
		if (opts.filter !== "all" && el.getAttribute("aria-hidden") === "true") return false;
		if (opts.filter !== "all" && !isVisible(el)) return false;
		if (opts.filter !== "all" && !opts.refId) {
			const r = el.getBoundingClientRect();
			if (opts.filter === "interactive") {
				if (!(r.bottom > -200 && r.top < window.innerHeight + 200)) return false;
			} else if (!(r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth && r.right > 0)) {
				return false;
			}
		}
		if (opts.filter === "interactive") return isInteractive(el);
		if (isInteractive(el) || isStructural(el)) return true;
		if (accessibleName(el).length > 0) return true;
		const role = roleOf(el);
		return role !== "generic" && role !== "image";
	}

	function ensureRef(el) {
		let existing = reg.reverse.get(el);
		if (existing) {
			const wr = reg.map[existing];
			if (wr && wr.deref() === el) return existing;
		}
		const ref = "ref_" + ++reg.counter;
		reg.map[ref] = new WeakRef(el);
		reg.reverse.set(el, ref);
		return ref;
	}

	const lines = [];
	let count = 0;
	const maxDepth = depth;
	const opts = { filter, refId: rootRef };

	function walk(el, d, force) {
		if (count >= maxElements || !el || !el.tagName) return;
		const include = force || shouldInclude(el, opts);
		if (include) {
			const role = roleOf(el);
			let name = accessibleName(el).replace(/\s+/g, " ").slice(0, 100);
			const ref = ensureRef(el);
			count += 1;
			let line = " ".repeat(d) + role;
			if (name) line += ' "' + name.replace(/"/g, '\\"') + '"';
			line += " [" + ref + "]";
			const href = el.getAttribute("href");
			if (href) line += ' href="' + href.slice(0, 120) + '"';
			const type = el.getAttribute("type");
			if (type) line += ' type="' + type + '"';
			const ph = el.getAttribute("placeholder");
			if (ph) line += ' placeholder="' + ph.slice(0, 80) + '"';
			lines.push(line);

			if (el.tagName.toLowerCase() === "select" && !isSensitive(el)) {
				const options = el.options || [];
				for (let i = 0; i < options.length && i < 30; i++) {
					const opt = options[i];
					let oline = " ".repeat(d + 1) + "option";
					const t = (opt.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100);
					if (t) oline += ' "' + t.replace(/"/g, '\\"') + '"';
					if (opt.selected) oline += " (selected)";
					if (opt.value && opt.value !== t) {
						oline += ' value="' + String(opt.value).slice(0, 80).replace(/"/g, '\\"') + '"';
					}
					lines.push(oline);
				}
			}
		}
		if (el.children && d < maxDepth) {
			for (const child of el.children) walk(child, include ? d + 1 : d, false);
		}
	}

	if (rootRef) {
		const wr = reg.map[rootRef];
		if (!wr) {
			return {
				error:
					"Element with ref_id '" +
					rootRef +
					"' not found. It may have been removed. Re-run interactive snapshot.",
				pageContent: "",
				viewport: { width: window.innerWidth, height: window.innerHeight },
			};
		}
		const el = wr.deref();
		if (!el || !document.contains(el)) {
			delete reg.map[rootRef];
			return {
				error:
					"Element with ref_id '" + rootRef + "' no longer exists. Re-run interactive snapshot.",
				pageContent: "",
				viewport: { width: window.innerWidth, height: window.innerHeight },
			};
		}
		walk(el, 0, true);
	} else if (document.body) {
		walk(document.body, 0, false);
	}

	let pageContent = lines.join("\n");
	let truncated = false;
	if (count >= maxElements) {
		pageContent += "\n[truncated at " + maxElements + " elements — use smaller depth or ref_id]";
		truncated = true;
	}
	if (pageContent.length > maxChars) {
		return {
			error:
				"Output exceeds " +
				maxChars +
				" character limit (" +
				pageContent.length +
				" characters). Try smaller depth or ref_id.",
			pageContent: "",
			viewport: { width: window.innerWidth, height: window.innerHeight },
		};
	}

	const snapshotId =
		"snap_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
	window[META] = {
		snapshotId,
		url: location.href,
		createdAt: new Date().toISOString(),
		filter,
		depth,
	};

	return {
		pageContent,
		viewport: { width: window.innerWidth, height: window.innerHeight },
		snapshotId,
		count,
		truncated,
		url: location.href,
		title: document.title,
	};
}

/**
 * Self-contained for page.evaluate.
 * Accepts a ref string or { ref, snapshotId?, checkOcclusion? }.
 */
export function resolveRefInPage(payload) {
	const NS = "__browserToolsRefs";
	const META = "__browserToolsSnapshotMeta";
	const ref = typeof payload === "string" ? payload : payload && payload.ref;
	const expectedSnapshotId =
		typeof payload === "string" ? null : payload && payload.snapshotId ? payload.snapshotId : null;
	const checkOcclusion =
		typeof payload === "string" ? true : payload && payload.checkOcclusion !== false;

	if (!ref) {
		return { error: "invalid_argument", message: "ref is required." };
	}

	const meta = window[META];
	if (expectedSnapshotId && meta && meta.snapshotId && meta.snapshotId !== expectedSnapshotId) {
		return {
			error: "stale_snapshot",
			message:
				'Snapshot "' +
				expectedSnapshotId +
				'" is no longer current (now "' +
				meta.snapshotId +
				'"). Re-run interactive snapshot.',
			snapshotId: meta.snapshotId,
		};
	}

	const reg = window[NS];
	if (!reg || !reg.map || !reg.map[ref]) {
		return {
			error: "stale_ref",
			message: 'No element found with reference: "' + ref + '". Re-run interactive snapshot.',
			snapshotId: meta && meta.snapshotId ? meta.snapshotId : null,
		};
	}
	const el = reg.map[ref].deref();
	if (!el || !document.contains(el)) {
		delete reg.map[ref];
		return {
			error: "stale_ref",
			message: 'Element "' + ref + '" no longer exists on the page.',
			snapshotId: meta && meta.snapshotId ? meta.snapshotId : null,
		};
	}
	if (typeof el.scrollIntoView === "function") {
		el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
	}
	const r = el.getBoundingClientRect();
	const x = r.left + r.width / 2;
	const y = r.top + r.height / 2;

	let coveredBy = null;
	if (checkOcclusion && typeof document.elementFromPoint === "function" && r.width > 0 && r.height > 0) {
		const top = document.elementFromPoint(x, y);
		if (top && top !== el && !el.contains(top) && !top.contains(el)) {
			const tag = top.tagName ? top.tagName.toLowerCase() : "unknown";
			const id = top.id ? "#" + top.id : "";
			const cls =
				top.classList && top.classList.length
					? "." + Array.from(top.classList).slice(0, 3).join(".")
					: "";
			const role = top.getAttribute && top.getAttribute("role");
			const name =
				(top.getAttribute && (top.getAttribute("aria-label") || top.getAttribute("title"))) ||
				(top.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
			coveredBy = {
				tag,
				selector: tag + id + cls,
				role: role || null,
				name: name || null,
			};
		}
	}

	return {
		ok: true,
		ref,
		tag: el.tagName.toLowerCase(),
		role: el.getAttribute("role") || null,
		type: el.getAttribute("type") || null,
		x,
		y,
		width: r.width,
		height: r.height,
		url: location.href,
		snapshotId: meta && meta.snapshotId ? meta.snapshotId : null,
		coveredBy,
	};
}

/**
 * Fill / select / check a ref in-page. Self-contained for page.evaluate
 * (must not call other module functions — puppeteer serializes only this fn).
 * payload: { ref, value, snapshotId?, mode?: "fill"|"select"|"check" }
 */
export function mutateRefInPage(payload) {
	const NS = "__browserToolsRefs";
	const META = "__browserToolsSnapshotMeta";
	const ref = payload && payload.ref;
	const expectedSnapshotId = payload && payload.snapshotId ? payload.snapshotId : null;
	const mode = (payload && payload.mode) || "fill";
	const value = payload && payload.value == null ? "" : String(payload.value);

	if (!ref) return { error: "invalid_argument", message: "ref is required." };

	const meta = window[META];
	if (expectedSnapshotId && meta && meta.snapshotId && meta.snapshotId !== expectedSnapshotId) {
		return {
			error: "stale_snapshot",
			message:
				'Snapshot "' +
				expectedSnapshotId +
				'" is no longer current (now "' +
				meta.snapshotId +
				'"). Re-run interactive snapshot.',
			snapshotId: meta.snapshotId,
		};
	}

	const reg = window[NS];
	if (!reg || !reg.map || !reg.map[ref]) {
		return {
			error: "stale_ref",
			message: 'No element found with reference: "' + ref + '". Re-run interactive snapshot.',
		};
	}
	const el = reg.map[ref].deref();
	if (!el || !document.contains(el)) {
		delete reg.map[ref];
		return { error: "stale_ref", message: 'Element "' + ref + '" no longer exists on the page.' };
	}

	if (typeof el.scrollIntoView === "function") {
		el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
	}

	const tag = el.tagName.toLowerCase();
	const type = (el.getAttribute("type") || "").toLowerCase();

	if (mode === "check") {
		const want =
			value === "" || value === "true" || value === "1" || value === "on" || value === "yes"
				? true
				: value === "false" || value === "0" || value === "off" || value === "no"
					? false
					: Boolean(value);
		if (tag === "input" && (type === "checkbox" || type === "radio")) {
			if (el.checked !== want) el.click();
			return { ok: true, action: "check", ref, checked: el.checked, tag, type };
		}
		const role = el.getAttribute("role");
		if (role === "checkbox" || role === "switch" || role === "menuitemcheckbox") {
			const pressed = el.getAttribute("aria-checked") === "true";
			if (pressed !== want) el.click();
			return {
				ok: true,
				action: "check",
				ref,
				checked: el.getAttribute("aria-checked") === "true",
				tag,
				role,
			};
		}
		return {
			error: "unsupported_element",
			message: 'check requires checkbox/radio/switch; got <' + tag + '> type="' + type + '".',
		};
	}

	if (mode === "select" || (mode === "fill" && tag === "select")) {
		if (tag !== "select") {
			return { error: "unsupported_element", message: "select requires a <select> element." };
		}
		const options = Array.from(el.options || []);
		let match = options.find((o) => o.value === value);
		if (!match) match = options.find((o) => (o.textContent || "").trim() === value);
		if (!match) match = options.find((o) => (o.textContent || "").trim().includes(value));
		if (!match) {
			return {
				error: "option_not_found",
				message: 'No <option> matched "' + value.slice(0, 80) + '".',
			};
		}
		el.value = match.value;
		el.dispatchEvent(new Event("input", { bubbles: true }));
		el.dispatchEvent(new Event("change", { bubbles: true }));
		return {
			ok: true,
			action: "select",
			ref,
			value: match.value,
			label: (match.textContent || "").trim().slice(0, 100),
			tag,
		};
	}

	if (tag === "input" || tag === "textarea" || el.isContentEditable) {
		el.focus();
		if (tag === "input" || tag === "textarea") {
			const proto =
				tag === "input" ? window.HTMLInputElement.prototype : window.HTMLTextAreaElement.prototype;
			const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
			if (descriptor && descriptor.set) descriptor.set.call(el, value);
			else el.value = value;
			el.dispatchEvent(new Event("input", { bubbles: true }));
			el.dispatchEvent(new Event("change", { bubbles: true }));
		} else {
			el.textContent = value;
			el.dispatchEvent(new Event("input", { bubbles: true }));
		}
		return { ok: true, action: "fill", ref, tag, type, length: value.length };
	}

	return {
		error: "unsupported_element",
		message: "fill requires input/textarea/contenteditable/select; got <" + tag + ">.",
	};
}

export async function dispatchClick(page, x, y, options = {}) {
	const client = await page.createCDPSession();
	try {
		const button = options.button || "left";
		const clickCount = options.clickCount || 1;
		await client.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
		await client.send("Input.dispatchMouseEvent", {
			type: "mousePressed",
			x,
			y,
			button,
			clickCount,
		});
		await client.send("Input.dispatchMouseEvent", {
			type: "mouseReleased",
			x,
			y,
			button,
			clickCount,
		});
	} finally {
		await client.detach().catch(() => {});
	}
}

export async function dispatchKey(page, key, options = {}) {
	const client = await page.createCDPSession();
	try {
		const text = options.text || "";
		if (text) {
			await client.send("Input.insertText", { text });
			return;
		}
		await client.send("Input.dispatchKeyEvent", {
			type: "keyDown",
			key,
			code: options.code || key,
			windowsVirtualKeyCode: options.keyCode,
			nativeVirtualKeyCode: options.keyCode,
		});
		await client.send("Input.dispatchKeyEvent", {
			type: "keyUp",
			key,
			code: options.code || key,
			windowsVirtualKeyCode: options.keyCode,
			nativeVirtualKeyCode: options.keyCode,
		});
	} finally {
		await client.detach().catch(() => {});
	}
}

const KEY_ALIASES = {
	enter: { key: "Enter", code: "Enter", keyCode: 13 },
	return: { key: "Enter", code: "Enter", keyCode: 13 },
	tab: { key: "Tab", code: "Tab", keyCode: 9 },
	escape: { key: "Escape", code: "Escape", keyCode: 27 },
	esc: { key: "Escape", code: "Escape", keyCode: 27 },
	backspace: { key: "Backspace", code: "Backspace", keyCode: 8 },
	delete: { key: "Delete", code: "Delete", keyCode: 46 },
	space: { key: " ", code: "Space", keyCode: 32 },
	arrowup: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 },
	arrowdown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
	arrowleft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 },
	arrowright: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
};

export function normalizeKey(raw) {
	const trimmed = String(raw || "").trim();
	if (!trimmed) return null;
	const lower = trimmed.toLowerCase();
	if (KEY_ALIASES[lower]) return KEY_ALIASES[lower];
	if (trimmed.length === 1) {
		return { key: trimmed, code: "Key" + trimmed.toUpperCase(), text: trimmed };
	}
	return { key: trimmed, code: trimmed };
}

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

/** Self-contained for page.evaluate */
export function resolveRefInPage(ref) {
	const NS = "__browserToolsRefs";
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
		return {
			error: "stale_ref",
			message: 'Element "' + ref + '" no longer exists on the page.',
		};
	}
	if (typeof el.scrollIntoView === "function") {
		el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
	}
	const r = el.getBoundingClientRect();
	return {
		ok: true,
		ref,
		tag: el.tagName.toLowerCase(),
		role: el.getAttribute("role") || null,
		x: r.left + r.width / 2,
		y: r.top + r.height / 2,
		width: r.width,
		height: r.height,
		url: location.href,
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

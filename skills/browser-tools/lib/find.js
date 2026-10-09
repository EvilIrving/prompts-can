/**
 * Semantic element finder injected into page/frame.
 * Self-contained for page.evaluate — no module closures.
 *
 * payload: {
 *   by: "role"|"text"|"label"|"placeholder"|"testid",
 *   query: string,
 *   exact?: boolean,
 *   name?: string,  // for role: accessible name filter
 *   action?: "list"|"click"|"fill"|"check"|"hover",
 *   value?: string,
 *   max?: number
 * }
 */

export function findInPage(payload) {
	const by = (payload && payload.by) || "text";
	const query = payload && payload.query != null ? String(payload.query) : "";
	const exact = Boolean(payload && payload.exact);
	const nameFilter = payload && payload.name != null ? String(payload.name) : "";
	const action = (payload && payload.action) || "list";
	const value = payload && payload.value != null ? String(payload.value) : "";
	const max = Math.min(Math.max(Number(payload && payload.max) || 10, 1), 50);

	if (!query && by !== "role") {
		return { error: "invalid_argument", message: "find requires a query string." };
	}
	if (by === "role" && !query) {
		return { error: "invalid_argument", message: "find role requires a role name." };
	}

	function visible(el) {
		const st = window.getComputedStyle(el);
		if (st.display === "none" || st.visibility === "hidden") return false;
		const opacity = st.opacity === "" || st.opacity == null ? 1 : Number(st.opacity);
		if (opacity === 0) return false;
		if (el.offsetWidth === 0 && el.offsetHeight === 0) return false;
		return true;
	}

	function roleOf(el) {
		const explicit = el.getAttribute("role");
		if (explicit) return explicit.toLowerCase();
		const tag = el.tagName.toLowerCase();
		const type = (el.getAttribute("type") || "").toLowerCase();
		if (tag === "a") return "link";
		if (tag === "button") return "button";
		if (tag === "select") return "combobox";
		if (tag === "textarea") return "textbox";
		if (tag === "input") {
			if (type === "checkbox") return "checkbox";
			if (type === "radio") return "radio";
			if (type === "submit" || type === "button" || type === "reset") return "button";
			return "textbox";
		}
		if (/^h[1-6]$/.test(tag)) return "heading";
		return tag;
	}

	function accessibleName(el) {
		for (const attr of ["aria-label", "placeholder", "title", "alt"]) {
			const v = el.getAttribute(attr);
			if (v && v.trim()) return v.trim();
		}
		if (el.id) {
			const lab = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
			if (lab) return (lab.textContent || "").trim();
		}
		const tag = el.tagName.toLowerCase();
		const type = (el.getAttribute("type") || "").toLowerCase();
		if (tag === "input" && (type === "checkbox" || type === "radio")) {
			const val = el.getAttribute("value") || el.value;
			if (val && String(val).trim()) return String(val).trim().slice(0, 120);
		}
		return (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120);
	}

	function matchText(hay, needle) {
		if (!needle) return true;
		const h = hay.toLowerCase();
		const n = needle.toLowerCase();
		return exact ? h === n : h.includes(n);
	}

	const candidates = [];
	const all = document.querySelectorAll("a, button, input, select, textarea, summary, [role], label, h1, h2, h3, h4, [contenteditable='true']");
	for (const el of all) {
		if (!visible(el)) continue;
		const role = roleOf(el);
		const name = accessibleName(el);
		let ok = false;

		if (by === "role") {
			ok = role === query.toLowerCase();
			if (ok && nameFilter) ok = matchText(name, nameFilter);
		} else if (by === "text") {
			ok = matchText(name, query) || matchText((el.textContent || "").replace(/\s+/g, " ").trim(), query);
		} else if (by === "label") {
			ok = matchText(name, query);
			if (!ok && el.tagName.toLowerCase() === "label") {
				ok = matchText((el.textContent || "").trim(), query);
			}
		} else if (by === "placeholder") {
			ok = matchText(el.getAttribute("placeholder") || "", query);
		} else if (by === "testid") {
			ok = el.getAttribute("data-testid") === query || matchText(el.getAttribute("data-testid") || "", query);
		}

		if (!ok) continue;
		const r = el.getBoundingClientRect();
		candidates.push({
			el,
			role,
			name: name.slice(0, 100),
			tag: el.tagName.toLowerCase(),
			type: el.getAttribute("type") || null,
			x: r.left + r.width / 2,
			y: r.top + r.height / 2,
		});
		if (candidates.length >= max * 3) break;
	}

	if (candidates.length === 0) {
		return { error: "not_found", message: `No visible element matched ${by} "${query}${nameFilter ? `" name="${nameFilter}` : ""}".`, matches: [] };
	}

	const matches = candidates.slice(0, max).map((c, i) => ({
		index: i,
		role: c.role,
		name: c.name,
		tag: c.tag,
		type: c.type,
		x: c.x,
		y: c.y,
	}));

	if (action === "list") {
		return { ok: true, action: "list", by, query, name: nameFilter || null, matches, count: matches.length };
	}

	function actionableScore(c) {
		const tag = c.tag;
		const type = (c.type || "").toLowerCase();
		if (action === "fill") {
			if (tag === "input" && type !== "submit" && type !== "button" && type !== "checkbox" && type !== "radio") return 3;
			if (tag === "textarea" || c.el.isContentEditable) return 3;
			if (tag === "select") return 3;
			if (tag === "label") return 2;
			return 0;
		}
		if (action === "check") {
			if (tag === "input" && (type === "checkbox" || type === "radio")) return 3;
			if (c.role === "checkbox" || c.role === "switch") return 3;
			return 0;
		}
		if (tag === "button" || c.role === "button" || tag === "a" || c.role === "link") return 3;
		if (tag === "summary" || tag === "input") return 2;
		return 1;
	}

	candidates.sort((a, b) => actionableScore(b) - actionableScore(a));
	const bestScore = actionableScore(candidates[0]);
	const top = candidates.filter((c) => actionableScore(c) === bestScore && bestScore > 0);

	if (top.length === 0) {
		return {
			error: "unsupported_element",
			message: `Matched elements are not usable for action "${action}".`,
			matches,
		};
	}

	if (top.length > 1 && !exact && !(by === "role" && nameFilter)) {
		return {
			error: "ambiguous",
			message: `Matched ${top.length} elements; pass --exact, refine the query, or use --name with role.`,
			matches: top.slice(0, max).map((c, i) => ({
				index: i,
				role: c.role,
				name: c.name,
				tag: c.tag,
				type: c.type,
				x: c.x,
				y: c.y,
			})),
		};
	}

	const target = top[0];
	if (typeof target.el.scrollIntoView === "function") {
		target.el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
	}

	if (action === "hover") {
		return { ok: true, action: "hover", by, query, match: matches[0], x: target.x, y: target.y };
	}

	if (action === "click") {
		target.el.click();
		return { ok: true, action: "click", by, query, match: matches[0] };
	}

	if (action === "check") {
		const want = value === "" || value === "true" || value === "1" || value === "on";
		const type = (target.el.getAttribute("type") || "").toLowerCase();
		if (target.tag === "input" && (type === "checkbox" || type === "radio")) {
			if (target.el.checked !== want) target.el.click();
			return { ok: true, action: "check", by, query, match: matches[0], checked: target.el.checked };
		}
		target.el.click();
		return { ok: true, action: "check", by, query, match: matches[0] };
	}

	if (action === "fill") {
		const el = target.el;
		const tag = el.tagName.toLowerCase();
		if (tag === "select") {
			const options = Array.from(el.options || []);
			let match = options.find((o) => o.value === value) || options.find((o) => (o.textContent || "").trim() === value);
			if (!match) match = options.find((o) => (o.textContent || "").trim().includes(value));
			if (!match) return { error: "option_not_found", message: `No option matched "${value.slice(0, 80)}".`, matches };
			el.value = match.value;
			el.dispatchEvent(new Event("input", { bubbles: true }));
			el.dispatchEvent(new Event("change", { bubbles: true }));
			return { ok: true, action: "fill", by, query, match: matches[0], value: match.value };
		}
		let input = el;
		if (tag === "label") {
			input = el.control || (el.htmlFor ? document.getElementById(el.htmlFor) : null) || el.querySelector("input, textarea, select");
		}
		if (!input) return { error: "unsupported_element", message: "fill target is not an input.", matches };
		input.focus();
		const itag = input.tagName.toLowerCase();
		if (itag === "input" || itag === "textarea") {
			const proto = itag === "input" ? window.HTMLInputElement.prototype : window.HTMLTextAreaElement.prototype;
			const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
			if (descriptor && descriptor.set) descriptor.set.call(input, value);
			else input.value = value;
			input.dispatchEvent(new Event("input", { bubbles: true }));
			input.dispatchEvent(new Event("change", { bubbles: true }));
		} else if (input.isContentEditable) {
			input.textContent = value;
			input.dispatchEvent(new Event("input", { bubbles: true }));
		} else {
			return { error: "unsupported_element", message: "fill target is not editable.", matches };
		}
		return { ok: true, action: "fill", by, query, match: matches[0], length: value.length };
	}

	return { error: "invalid_argument", message: `Unknown find action: ${action}` };
}

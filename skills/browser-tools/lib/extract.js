import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { config } from "./config.js";
import { clampText, looksLikeRawHtml, presentReadableContent } from "./content-boundary.js";

export function htmlToMarkdown(html) {
	const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
	turndown.use(gfm);
	turndown.addRule("removeEmptyLinks", {
		filter: (node) => node.nodeName === "A" && !node.textContent?.trim(),
		replacement: () => "",
	});
	turndown.remove(["script", "style", "noscript", "iframe", "svg"]);
	return turndown
		.turndown(html)
		.replace(/\[\\?\[\s*\\?\]\]\([^)]*\)/g, "")
		.replace(/ +/g, " ")
		.replace(/\s+([,.])/g, "$1")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

function filterSections(markdown, filterText) {
	if (!filterText || !markdown) return markdown;
	const needle = String(filterText).toLowerCase();
	const parts = markdown.split(/(?=^#{1,6}\s)/m).filter(Boolean);
	if (parts.length <= 1) {
		// No headings: keep paragraphs containing the needle
		const paras = markdown.split(/\n{2,}/);
		const hit = paras.filter((p) => p.toLowerCase().includes(needle));
		return hit.length ? hit.join("\n\n") : markdown;
	}
	const hit = parts.filter((p) => p.toLowerCase().includes(needle));
	return hit.length ? hit.join("\n\n").trim() : markdown;
}

function finalizeReadable(title, content, source, maxChars, options = {}) {
	let body = content || "";
	if (looksLikeRawHtml(body)) {
		// Last-resort strip: keep text-ish lines only
		body = body
			.replace(/<script[\s\S]*?<\/script>/gi, " ")
			.replace(/<style[\s\S]*?<\/style>/gi, " ")
			.replace(/<\/?[a-zA-Z][^>]*>/g, " ")
			.replace(/\s+/g, " ")
			.trim();
		source = `${source}+stripped`;
	}
	if (options.filter) {
		const filtered = filterSections(body, options.filter);
		if (filtered && filtered !== body) {
			body = filtered;
			source = `${source}+filter`;
		}
	}
	const presented = presentReadableContent(body || "(Could not extract readable content)", {
		maxChars,
		wrap: options.wrap !== false,
		label: options.label || "PAGE_CONTENT",
	});
	return {
		title: title || "",
		content: presented.content,
		wrapped: presented.wrapped,
		source,
		truncated: presented.truncated,
		charCount: presented.charCount,
		untrusted: true,
		blockedRawHtml: presented.blockedRawHtml,
		nonce: presented.nonce,
		filter: options.filter || null,
	};
}

/**
 * Extract readable article markdown with budgets. Never returns raw DOM.
 */
export function extractArticle(html, pageUrl, options = {}) {
	const maxChars = options.maxChars ?? config.maxOutputChars;
	const dom = new JSDOM(html, { url: pageUrl });
	const document = dom.window.document;
	const article = new Readability(document).parse();

	let title = document.title || "";
	let content = "";
	let source = "fallback";

	if (article?.content) {
		title = article.title || title;
		content = htmlToMarkdown(article.content);
		source = "readability";
	} else {
		document.querySelectorAll("script, style, noscript, nav, header, footer, aside, iframe, svg").forEach((el) =>
			el.remove(),
		);
		const main =
			document.querySelector("main, article, [role='main'], .content, #content") || document.body;
		content = htmlToMarkdown(main?.innerHTML || "");
		// If markdown still noisy, fall back to plain text of main
		if (!content || looksLikeRawHtml(content) || content.length < 80) {
			const plain = (main?.textContent || "").replace(/\s+/g, " ").trim();
			if (plain.length > content.length) {
				content = plain;
				source = "text-fallback";
			}
		}
	}

	return finalizeReadable(title, content, source, maxChars, options);
}

/**
 * Fast main-text extraction (plain text, no tags).
 */
export function extractText(html, pageUrl, options = {}) {
	const maxChars = options.maxChars ?? config.maxOutputChars;
	const dom = new JSDOM(html, { url: pageUrl });
	const document = dom.window.document;
	document.querySelectorAll("script, style, noscript, iframe, svg").forEach((el) => el.remove());
	const selectors = [
		"article",
		"main",
		'[class*="articleBody"]',
		'[class*="article-body"]',
		'[class*="post-content"]',
		'[class*="entry-content"]',
		'[class*="content-body"]',
		'[role="main"]',
		".content",
		"#content",
	];

	let best = "";
	for (const sel of selectors) {
		for (const el of document.querySelectorAll(sel)) {
			const text = (el.textContent || "").replace(/\s+/g, " ").trim();
			if (text.length > best.length) best = text;
		}
	}
	if (!best) {
		best = (document.body?.textContent || "").replace(/\s+/g, " ").trim();
	}

	return finalizeReadable(document.title || "", best, "text", maxChars, options);
}

/**
 * Compact heading outline for long pages — orientation before full read.
 */
export function extractOutline(html, pageUrl, options = {}) {
	const maxChars = options.maxChars ?? Math.min(12000, config.maxOutputChars);
	const dom = new JSDOM(html, { url: pageUrl });
	const document = dom.window.document;
	const lines = [];
	for (const el of document.querySelectorAll("h1, h2, h3, h4")) {
		const level = Number(el.tagName.substring(1));
		const text = (el.textContent || "").replace(/\s+/g, " ").trim();
		if (!text) continue;
		lines.push(`${"#".repeat(level)} ${text}`);
		if (lines.join("\n").length > maxChars) break;
	}
	const content = lines.length ? lines.join("\n") : "(No headings found)";
	return finalizeReadable(document.title || "", content, "outline", maxChars, options);
}

export { clampText, looksLikeRawHtml, presentReadableContent };

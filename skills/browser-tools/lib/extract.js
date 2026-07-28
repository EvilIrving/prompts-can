import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { config } from "./config.js";

export function htmlToMarkdown(html) {
	const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
	turndown.use(gfm);
	turndown.addRule("removeEmptyLinks", {
		filter: (node) => node.nodeName === "A" && !node.textContent?.trim(),
		replacement: () => "",
	});
	return turndown
		.turndown(html)
		.replace(/\[\\?\[\s*\\?\]\]\([^)]*\)/g, "")
		.replace(/ +/g, " ")
		.replace(/\s+([,.])/g, "$1")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

/**
 * Extract readable article markdown with budgets.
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
		document.querySelectorAll("script, style, noscript, nav, header, footer, aside").forEach((el) =>
			el.remove(),
		);
		const main =
			document.querySelector("main, article, [role='main'], .content, #content") || document.body;
		content = htmlToMarkdown(main?.innerHTML || "");
	}

	let truncated = false;
	if (content.length > maxChars) {
		content = content.slice(0, maxChars);
		truncated = true;
	}

	return {
		title,
		content: content || "(Could not extract readable content)",
		source,
		truncated,
		charCount: content.length,
	};
}

/**
 * Fast main-text extraction (no markdown conversion).
 */
export function extractText(html, pageUrl, options = {}) {
	const maxChars = options.maxChars ?? config.maxOutputChars;
	const dom = new JSDOM(html, { url: pageUrl });
	const document = dom.window.document;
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
			const text = (el.innerText || "").replace(/\s+/g, " ").trim();
			if (text.length > best.length) best = text;
		}
	}
	if (!best) {
		best = (document.body?.innerText || "").replace(/\s+/g, " ").trim();
	}

	let truncated = false;
	if (best.length > maxChars) {
		best = best.slice(0, maxChars);
		truncated = true;
	}

	return {
		title: document.title || "",
		content: best || "(Could not extract text)",
		source: "text",
		truncated,
		charCount: best.length,
	};
}

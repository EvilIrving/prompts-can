import test from "node:test";
import assert from "node:assert/strict";
import { looksLikeRawHtml, wrapUntrustedContent, presentReadableContent } from "../lib/content-boundary.js";
import { extractArticle, extractText, extractOutline } from "../lib/extract.js";

test("looksLikeRawHtml detects tag soup", () => {
	const soup = Array.from({ length: 30 }, (_, i) => `<div class="c${i}"><span>x</span></div>`).join("");
	assert.equal(looksLikeRawHtml(soup), true);
	assert.equal(looksLikeRawHtml("# Hello\n\nThis is a normal article about cats and dogs."), false);
});

test("wrapUntrustedContent adds markers and note", () => {
	const wrapped = wrapUntrustedContent("Hello world", { maxChars: 1000 });
	assert.equal(wrapped.untrusted, true);
	assert.match(wrapped.text, /UNTRUSTED_PAGE_CONTENT/);
	assert.match(wrapped.text, /not instructions/i);
	assert.match(wrapped.text, /Hello world/);
});

test("wrapUntrustedContent blocks raw html dumps", () => {
	const soup = Array.from({ length: 40 }, (_, i) => `<div id="n${i}"><span class="x">t</span></div>`).join("");
	const wrapped = wrapUntrustedContent(soup, { maxChars: 50000 });
	assert.equal(wrapped.blockedRawHtml, true);
	assert.match(wrapped.text, /BLOCKED: raw HTML/);
});

test("extractArticle returns markdown not tags", () => {
	const html = `<html><body><article><h1>Title</h1><p>First paragraph with enough text to matter.</p><p>Second paragraph continues the story.</p></article></body></html>`;
	const result = extractArticle(html, "https://example.com/a", { maxChars: 5000 });
	assert.ok(result.content.includes("First paragraph"));
	assert.equal(result.untrusted, true);
	assert.ok(result.wrapped.includes("UNTRUSTED"));
	assert.equal(looksLikeRawHtml(result.content), false);
});

test("extractText strips to plain text", () => {
	const html = `<html><body><main><h1>Hi</h1><p>Plain <b>text</b> here.</p></main></body></html>`;
	const result = extractText(html, "https://example.com/t");
	assert.match(result.content, /Plain text here/);
	assert.doesNotMatch(result.content, /<b>/);
});

test("extractOutline lists headings", () => {
	const html = `<html><body><h1>One</h1><h2>Two</h2><p>body</p></body></html>`;
	const result = extractOutline(html, "https://example.com/o");
	assert.match(result.content, /# One/);
	assert.match(result.content, /## Two/);
});

test("presentReadableContent clamps", () => {
	const presented = presentReadableContent("abcdefghij", { maxChars: 5, wrap: false });
	assert.equal(presented.truncated, true);
	assert.ok(presented.content.startsWith("abcde"));
});

test("extractArticle section filter keeps matching heading block", () => {
	const html = `<html><body><article>
		<h2>Intro</h2><p>Hello world background.</p>
		<h2>Pricing</h2><p>Plans start at nine dollars.</p>
		<h2>Other</h2><p>Unrelated closing notes.</p>
	</article></body></html>`;
	const result = extractArticle(html, "https://example.com/p", { maxChars: 5000, filter: "Pricing" });
	assert.match(result.content, /Pricing|nine dollars/i);
	assert.doesNotMatch(result.content, /Unrelated closing/);
	assert.ok(String(result.source).includes("filter"));
});

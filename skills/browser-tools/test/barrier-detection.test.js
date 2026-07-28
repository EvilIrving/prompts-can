import test from "node:test";
import assert from "node:assert/strict";
import { detectBarrier } from "../lib/barrier-detection.js";

test("recognizes readable pages", () => {
	const result = detectBarrier("<html><title>Article</title><body><article>Useful research content</article></body></html>", "https://example.com/article");
	assert.equal(result.status, "ready");
});

test("pauses for login", () => {
	const result = detectBarrier("<html><body><form><input type='password'></form></body></html>", "https://example.com/article");
	assert.deepEqual([result.status, result.reason], ["paused", "login-required"]);
});

test("pauses for human verification", () => {
	const result = detectBarrier("<html><body><iframe src='https://captcha.example/challenge'></iframe></body></html>", "https://example.com/article");
	assert.deepEqual([result.status, result.reason], ["paused", "human-verification"]);
});

test("blocks paywalls before login handling", () => {
	const result = detectBarrier("<html><body><div class='paywall'>Subscribe to continue</div><input type='password'></body></html>", "https://example.com/article");
	assert.deepEqual([result.status, result.reason], ["blocked", "paywall"]);
});

test("does not pause a long article for a dormant login dialog", () => {
	const article = "Research content ".repeat(400);
	const html = `<html><body><article>${article}</article><dialog><input type='password'></dialog></body></html>`;
	const result = detectBarrier(html, "https://example.com/article");
	assert.equal(result.status, "ready");
});

test("does not pause a long article for a comment captcha", () => {
	const article = "Research content ".repeat(400);
	const html = `<html><body><article>${article}</article><footer><iframe src='https://captcha.example/comments'></iframe></footer></body></html>`;
	const result = detectBarrier(html, "https://example.com/article");
	assert.equal(result.status, "ready");
});

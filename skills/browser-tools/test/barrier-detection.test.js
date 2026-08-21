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

test("blocks CloudFront country restrictions as geo restrictions", () => {
	const html = `<html><title>The request could not be satisfied</title><body><h1>403 ERROR</h1><p>The Amazon CloudFront distribution is configured to block access from your country.</p></body></html>`;
	const result = detectBarrier(html, "https://example.com/product");
	assert.deepEqual([result.status, result.reason], ["blocked", "geo_restriction"]);
});

test("blocks generic access denied pages", () => {
	const html = `<html><title>Access Denied</title><body><h1>403 Forbidden</h1><p>You don't have permission to access this resource.</p></body></html>`;
	const result = detectBarrier(html, "https://example.com/product");
	assert.deepEqual([result.status, result.reason], ["blocked", "access_denied"]);
});

test("does not block a long article that discusses geo restrictions", () => {
	const article = "Research content ".repeat(400);
	const html = `<html><title>CDN troubleshooting guide</title><body><article>${article} A site may be not available in your region.</article></body></html>`;
	const result = detectBarrier(html, "https://example.com/guide");
	assert.equal(result.status, "ready");
});

test("uses the main document status for empty HTTP error pages", () => {
	const cases = [
		[401, "paused", "authentication_required"],
		[403, "blocked", "access_denied"],
		[404, "unavailable", "not_found"],
		[410, "unavailable", "gone"],
		[429, "retry_later", "rate_limited"],
		[451, "blocked", "legal_restriction"],
		[500, "retry_later", "service_unavailable"],
		[503, "retry_later", "service_unavailable"],
	];
	for (const [httpStatus, status, reason] of cases) {
		const result = detectBarrier("<html><body></body></html>", "https://example.com/resource", { httpStatus });
		assert.deepEqual([result.status, result.reason], [status, reason], `HTTP ${httpStatus}`);
	}
});

test("preserves retry-after metadata for rate limits", () => {
	const result = detectBarrier("<html><body>Too Many Requests</body></html>", "https://example.com/resource", {
		httpStatus: 429,
		retryAfter: "120",
	});
	assert.deepEqual([result.status, result.reason, result.retryAfter], ["retry_later", "rate_limited", "120"]);
});

test("recognizes soft error pages returned with HTTP 200", () => {
	const missing = detectBarrier("<html><title>Page Not Found</title><body>The page you're looking for doesn't exist.</body></html>", "https://example.com/missing", { httpStatus: 200 });
	assert.deepEqual([missing.status, missing.reason], ["unavailable", "not_found"]);
	const maintenance = detectBarrier("<html><title>Maintenance</title><body>Service temporarily unavailable</body></html>", "https://example.com/", { httpStatus: 200 });
	assert.deepEqual([maintenance.status, maintenance.reason], ["retry_later", "service_unavailable"]);
});

test("classifies no-content and navigation failures", () => {
	const cases = [
		[{ httpStatus: 204 }, "unavailable", "no_content"],
		[{ navigationError: "Error: net::ERR_NAME_NOT_RESOLVED" }, "unavailable", "dns_error"],
		[{ navigationError: "Error: net::ERR_CERT_AUTHORITY_INVALID" }, "unavailable", "tls_error"],
		[{ navigationError: "TimeoutError: Navigation timeout" }, "retry_later", "navigation_timeout"],
		[{ navigationError: "Error: net::ERR_CONNECTION_RESET" }, "retry_later", "network_error"],
		[{ navigationError: "Error: net::ERR_ABORTED" }, "unavailable", "navigation_aborted"],
	];
	for (const [response, status, reason] of cases) {
		const result = detectBarrier("<html><body></body></html>", "https://example.com/resource", response);
		assert.deepEqual([result.status, result.reason], [status, reason]);
	}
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

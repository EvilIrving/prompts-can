import test from "node:test";
import assert from "node:assert/strict";
import { sanitize, redactCookie } from "../lib/sanitize.js";

test("redacts sensitive object keys", () => {
	const out = sanitize({ password: "secret", token: "abc", ok: 1 });
	assert.equal(out.password, "[BLOCKED: Sensitive key]");
	assert.equal(out.token, "[BLOCKED: Sensitive key]");
	assert.equal(out.ok, 1);
});

test("blocks JWT-like strings", () => {
	const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signaturepart";
	assert.equal(sanitize(jwt), "[BLOCKED: JWT token]");
});

test("truncates deep objects", () => {
	const deep = { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } };
	const out = sanitize(deep, { maxDepth: 3 });
	assert.match(JSON.stringify(out), /TRUNCATED/);
});

test("limits arrays", () => {
	const out = sanitize(Array.from({ length: 150 }, (_, i) => i), { maxArrayItems: 10 });
	assert.equal(out.length, 11);
	assert.match(out[10], /TRUNCATED/);
});

test("redacts cookie values by default", () => {
	const c = redactCookie({
		name: "sid",
		value: "secret-value",
		domain: ".example.com",
		path: "/",
		httpOnly: true,
		secure: true,
		sameSite: "Lax",
	});
	assert.equal(c.value, "[redacted]");
	assert.equal(c.name, "sid");
});

test("can include cookie values when asked", () => {
	const c = redactCookie({ name: "sid", value: "secret-value", domain: "x", path: "/" }, true);
	assert.equal(c.value, "secret-value");
});

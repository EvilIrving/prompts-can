import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { findInPage } from "../lib/find.js";

function setupDom(html) {
	const dom = new JSDOM(html, { url: "https://example.com/", pretendToBeVisual: true });
	const { window } = dom;
	window.HTMLElement.prototype.getBoundingClientRect = function () {
		return { top: 10, bottom: 50, left: 10, right: 120, width: 110, height: 40 };
	};
	Object.defineProperty(window.HTMLElement.prototype, "offsetWidth", { get: () => 110 });
	Object.defineProperty(window.HTMLElement.prototype, "offsetHeight", { get: () => 40 });
	if (!window.CSS) window.CSS = {};
	if (!window.CSS.escape) window.CSS.escape = (s) => String(s).replace(/"/g, '\\"');
	return window;
}

function runInWindow(window, fn, args) {
	const context = vm.createContext(window);
	vm.runInContext("globalThis.window = globalThis; globalThis.document = document;", context);
	const runner = vm.runInContext(`(${fn.toString()})`, context);
	return runner(...args);
}

test("find text lists matching button", () => {
	const window = setupDom(`<html><body><button>Load more</button><a href="/x">Other</a></body></html>`);
	const result = runInWindow(window, findInPage, [{ by: "text", query: "Load more", action: "list" }]);
	assert.equal(result.ok, true);
	assert.ok(result.count >= 1);
	assert.equal(result.matches[0].tag, "button");
});

test("find label fill writes input", () => {
	const window = setupDom(
		`<html><body><label for="email">Email</label><input id="email" value="" /></body></html>`,
	);
	const result = runInWindow(window, findInPage, [
		{ by: "label", query: "Email", action: "fill", value: "a@b.com" },
	]);
	assert.equal(result.ok, true);
	assert.equal(window.document.querySelector("#email").value, "a@b.com");
});

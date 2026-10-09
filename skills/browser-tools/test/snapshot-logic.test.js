import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { buildSnapshotInPage, resolveRefInPage, mutateRefInPage } from "../lib/snapshot.js";

function setupDom(html) {
	const dom = new JSDOM(html, {
		url: "https://example.com/article",
		pretendToBeVisual: true,
	});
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
	// Expose browser globals expected by the snapshot function
	vm.runInContext("globalThis.window = globalThis; globalThis.document = document;", context);
	const runner = vm.runInContext(`(${fn.toString()})`, context);
	return runner(...args);
}

test("interactive snapshot assigns refs to buttons and links", () => {
	const window = setupDom(`<html><body>
		<main>
		  <h1>News</h1>
		  <button id="more">Read more</button>
		  <a href="/next">Next page</a>
		  <input type="password" value="secret" aria-label="Password" />
		</main>
		</body></html>`);

	const snap = runInWindow(window, buildSnapshotInPage, [
		{ filter: "interactive", depth: 10, maxChars: 20000 },
	]);
	assert.ok(snap.pageContent.includes("button"), snap.pageContent);
	assert.ok(snap.pageContent.includes("Read more"), snap.pageContent);
	assert.ok(snap.pageContent.includes("[ref_"), snap.pageContent);
	assert.ok(snap.pageContent.includes("link"), snap.pageContent);
	assert.ok(!snap.pageContent.includes("secret"), "password value must not appear");
	assert.ok(snap.snapshotId);
	assert.ok(window.__browserToolsRefs?.map);
});

test("stale ref returns error", () => {
	const window = setupDom(`<html><body><button>Go</button></body></html>`);
	runInWindow(window, buildSnapshotInPage, [{ filter: "interactive" }]);
	const bad = runInWindow(window, resolveRefInPage, ["ref_99999"]);
	assert.equal(bad.error, "stale_ref");
});

test("resolveRef returns coordinates for a real ref", () => {
	const window = setupDom(`<html><body><button>Go</button></body></html>`);
	const snap = runInWindow(window, buildSnapshotInPage, [{ filter: "interactive" }]);
	const m = snap.pageContent.match(/\[(ref_\d+)\]/);
	assert.ok(m, "expected a ref in snapshot");
	const resolved = runInWindow(window, resolveRefInPage, [m[1]]);
	assert.equal(resolved.ok, true);
	assert.equal(typeof resolved.x, "number");
	assert.equal(typeof resolved.y, "number");
	assert.equal(resolved.tag, "button");
	assert.equal(resolved.snapshotId, snap.snapshotId);
});

test("stale snapshot id is rejected", () => {
	const window = setupDom(`<html><body><button>Go</button></body></html>`);
	const snap = runInWindow(window, buildSnapshotInPage, [{ filter: "interactive" }]);
	const m = snap.pageContent.match(/\[(ref_\d+)\]/);
	const bad = runInWindow(window, resolveRefInPage, [{ ref: m[1], snapshotId: "snap_old" }]);
	assert.equal(bad.error, "stale_snapshot");
});

test("fill mutates input value", () => {
	const window = setupDom(`<html><body><input aria-label="Q" value="" /></body></html>`);
	const snap = runInWindow(window, buildSnapshotInPage, [{ filter: "interactive" }]);
	const m = snap.pageContent.match(/\[(ref_\d+)\]/);
	assert.ok(m, "expected a ref in snapshot");
	const result = runInWindow(window, mutateRefInPage, [{ ref: m[1], value: "hello", mode: "fill" }]);
	assert.equal(result.ok, true);
	assert.equal(window.document.querySelector("input").value, "hello");
});

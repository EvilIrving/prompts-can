import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const evals = JSON.parse(fs.readFileSync(new URL("../evals/evals.json", import.meta.url), "utf8"));

test("eval benchmark has the expected skill and unique cases", () => {
	assert.equal(evals.skill_name, "browser-tools");
	assert.ok(Array.isArray(evals.evals));
	assert.ok(evals.evals.length >= 8);
	const ids = evals.evals.map((entry) => entry.id);
	assert.equal(new Set(ids).size, ids.length);
});

test("each eval case contains the standard fields and assertions", () => {
	for (const entry of evals.evals) {
		assert.ok(entry.id);
		assert.equal(typeof entry.prompt, "string");
		assert.ok(entry.prompt.trim());
		assert.equal(typeof entry.expected_output, "string");
		assert.ok(entry.expected_output.trim());
		assert.ok(Array.isArray(entry.files));
		assert.ok(Array.isArray(entry.expectations));
		assert.ok(entry.expectations.length >= 3);
	}
});

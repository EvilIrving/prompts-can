#!/usr/bin/env node

/**
 * Unified entry for browser-tools.
 *
 *   node ./browser.js start
 *   node ./browser.js research open https://example.com --json
 *   node ./browser.js page article --json
 *   node ./browser.js action fill --ref ref_1 --value "q" --json
 *   node ./browser.js find text "Load more" click --json
 *   node ./browser.js batch --bail "start" "research open https://example.com --json" "page article --json"
 */

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const COMMANDS = {
	start: "browser-start.js",
	research: "browser-research.js",
	page: "browser-page.js",
	action: "browser-action.js",
	find: "browser-find.js",
	tabs: "browser-tabs.js",
	nav: "browser-nav.js",
	eval: "browser-eval.js",
	cookies: "browser-cookies.js",
	screenshot: "browser-screenshot.js",
	pick: "browser-pick.js",
	console: "browser-console.js",
	network: "browser-network.js",
	diagnose: "browser-console.js",
};

function usage(exitCode = 0) {
	console.log("Usage:");
	console.log("  browser.js <command> [args…]");
	console.log("  browser.js batch [--bail] [--json] <step> [<step>…]");
	console.log("");
	console.log("Commands:");
	for (const name of Object.keys(COMMANDS)) {
		console.log(`  ${name}`);
	}
	console.log("");
	console.log("Examples:");
	console.log('  browser.js start');
	console.log('  browser.js research open https://example.com --json');
	console.log('  browser.js page article --json');
	console.log('  browser.js find text "Accept" click --json');
	console.log('  browser.js batch --bail "research open https://example.com --json" "page article --json"');
	process.exit(exitCode);
}

function splitStep(step) {
	// Simple shell-ish split: respects double quotes
	const out = [];
	let cur = "";
	let inQuote = false;
	for (let i = 0; i < step.length; i++) {
		const ch = step[i];
		if (ch === '"') {
			inQuote = !inQuote;
			continue;
		}
		if (!inQuote && /\s/.test(ch)) {
			if (cur) out.push(cur);
			cur = "";
			continue;
		}
		cur += ch;
	}
	if (cur) out.push(cur);
	return out;
}

function runScript(scriptName, args) {
	return new Promise((resolve) => {
		const scriptPath = path.join(__dirname, scriptName);
		const child = spawn(process.execPath, [scriptPath, ...args], {
			stdio: ["ignore", "pipe", "pipe"],
			env: process.env,
		});
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (d) => {
			stdout += d;
		});
		child.stderr.on("data", (d) => {
			stderr += d;
		});
		child.on("close", (code) => {
			resolve({ code: code ?? 1, stdout, stderr, script: scriptName, args });
		});
	});
}

const argv = process.argv.slice(2);
if (!argv[0] || argv[0] === "--help" || argv[0] === "-h") usage(0);

if (argv[0] === "batch") {
	const bail = argv.includes("--bail");
	const json = argv.includes("--json");
	const steps = argv.filter((a) => a !== "batch" && a !== "--bail" && a !== "--json");
	if (steps.length === 0) {
		console.error("batch requires at least one step string");
		process.exit(1);
	}

	const results = [];
	for (const step of steps) {
		const parts = splitStep(step);
		const cmd = parts[0];
		const script = COMMANDS[cmd];
		if (!script) {
			const fail = { ok: false, step, error: `Unknown command: ${cmd}` };
			results.push(fail);
			if (json) console.log(JSON.stringify({ ok: false, results }, null, 2));
			else console.error(fail.error);
			process.exit(1);
		}
		const result = await runScript(script, parts.slice(1));
		results.push({
			ok: result.code === 0,
			step,
			code: result.code,
			stdout: result.stdout,
			stderr: result.stderr,
		});
		if (!json) {
			process.stdout.write(result.stdout);
			process.stderr.write(result.stderr);
		}
		if (result.code !== 0 && bail) {
			if (json) {
				console.log(JSON.stringify({ ok: false, stopped: true, results }, null, 2));
			} else {
				console.error(`batch stopped at step (exit ${result.code}): ${step}`);
			}
			process.exit(result.code);
		}
	}

	const ok = results.every((r) => r.ok);
	if (json) console.log(JSON.stringify({ ok, results }, null, 2));
	process.exit(ok ? 0 : 1);
}

const cmd = argv[0];
const script = COMMANDS[cmd];
if (!script) {
	console.error(`Unknown command: ${cmd}`);
	usage(1);
}

const result = await runScript(script, argv.slice(1));
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exit(result.code);

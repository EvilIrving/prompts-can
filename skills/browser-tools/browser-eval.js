#!/usr/bin/env node

import { config } from "./lib/config.js";
import {
	withBrowser,
	resolvePage,
	SessionError,
} from "./lib/session.js";
import { sanitize } from "./lib/sanitize.js";
import {
	parseCommonFlags,
	success,
	failure,
	emitJson,
	EXIT,
} from "./lib/result.js";

const flags = parseCommonFlags(process.argv.slice(2));
const code = flags.rest.join(" ");

if (!code || flags.help) {
	console.log("Usage: browser-eval.js 'code' [--target <id>] [--url <prefix>] [--json] [--unsafe-raw-output]");
	console.log("\nExamples:");
	console.log('  browser-eval.js "document.title"');
	console.log('  browser-eval.js "document.querySelectorAll(\'a\').length" --target ABC123 --json');
	console.log("\nDefault output is sanitized (credentials redacted, size budgeted).");
	console.log("Use --unsafe-raw-output only for local debugging; do not feed to models.");
	process.exit(code ? 0 : 1);
}

try {
	await withBrowser(async (browser) => {
		const { page, target } = await resolvePage(browser, {
			target: flags.target,
			url: flags.url,
			title: flags.title,
			preferResearchState: true,
		});

		const timeoutMs = config.commandTimeoutMs;
		let evalTimer;
		let result;
		try {
			result = await Promise.race([
				page.evaluate(async (c) => {
					const AsyncFunction = (async () => {}).constructor;
					// Support both expressions and statement blocks.
					try {
						return await new AsyncFunction(`return (${c})`)();
					} catch (error) {
						if (error instanceof SyntaxError) {
							return await new AsyncFunction(c)();
						}
						throw error;
					}
				}, code),
				new Promise((_, reject) => {
					evalTimer = setTimeout(
						() => reject(new Error(`execution_timeout after ${timeoutMs}ms`)),
						timeoutMs,
					);
				}),
			]);
		} finally {
			clearTimeout(evalTimer);
		}

		const data = flags.unsafeRaw ? result : sanitize(result);
		const payload = success("eval", { result: data, raw: Boolean(flags.unsafeRaw) }, { target });

		if (flags.json) {
			emitJson(payload, EXIT.ok);
			return;
		}

		// Human-friendly print (sanitized)
		const printable = data;
		if (Array.isArray(printable)) {
			for (let i = 0; i < printable.length; i++) {
				if (i > 0) console.log("");
				if (printable[i] && typeof printable[i] === "object") {
					for (const [key, value] of Object.entries(printable[i])) {
						console.log(`${key}: ${typeof value === "object" ? JSON.stringify(value) : value}`);
					}
				} else {
					console.log(printable[i]);
				}
			}
		} else if (typeof printable === "object" && printable !== null) {
			for (const [key, value] of Object.entries(printable)) {
				console.log(`${key}: ${typeof value === "object" ? JSON.stringify(value) : value}`);
			}
		} else {
			console.log(printable);
		}
	});
} catch (error) {
	const codeName =
		error instanceof SessionError
			? error.code
			: /execution_timeout/.test(error.message)
				? "execution_timeout"
				: "execution_failed";
	const payload = failure(codeName, error.message, error.extras || {});
	if (flags.json) emitJson(payload, EXIT.error);
	else {
		console.error(error.message);
		if (error.extras?.targets) {
			for (const t of error.extras.targets) console.error(`  ${t.id}  ${t.url}`);
		}
	}
	process.exit(EXIT.error);
}

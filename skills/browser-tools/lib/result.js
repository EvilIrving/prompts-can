/**
 * Unified CLI result envelope for agent-friendly output.
 * stdout: single JSON object when --json (or always for some commands)
 * human mode: readable text on stdout; still structured enough for agents
 */

export const EXIT = {
	ok: 0,
	error: 1,
	paused: 2,
	blocked: 3,
	analysisRequired: 4,
};

export function success(command, data, extras = {}) {
	return {
		ok: true,
		command,
		...extras,
		data,
	};
}

export function failure(code, message, extras = {}) {
	return {
		ok: false,
		error: {
			code,
			message,
			retryable: Boolean(extras.retryable),
			...("retryable" in extras ? {} : {}),
		},
		...Object.fromEntries(Object.entries(extras).filter(([k]) => k !== "retryable")),
	};
}

export function emitJson(payload, exitCode = EXIT.ok) {
	console.log(JSON.stringify(payload, null, 2));
	process.exitCode = exitCode;
}

export function emitHumanLines(lines) {
	for (const line of lines) console.log(line);
}

export function parseCommonFlags(argv) {
	const flags = {
		json: false,
		help: false,
		newTab: false,
		reload: false,
		unsafeRaw: false,
		includeValues: false,
		target: null,
		url: null,
		title: null,
		rest: [],
	};

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--json") flags.json = true;
		else if (arg === "--help" || arg === "-h") flags.help = true;
		else if (arg === "--new") flags.newTab = true;
		else if (arg === "--reload") flags.reload = true;
		else if (arg === "--unsafe-raw-output") flags.unsafeRaw = true;
		else if (arg === "--include-values") flags.includeValues = true;
		else if (arg === "--target" || arg.startsWith("--target=")) {
			flags.target = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
		} else if (arg === "--url" || arg.startsWith("--url=")) {
			flags.url = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
		} else if (arg === "--title" || arg.startsWith("--title=")) {
			flags.title = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
		} else {
			flags.rest.push(arg);
		}
	}
	return flags;
}

export function exitForBarrier(reason, status = null) {
	if (status === "analysis_required") return EXIT.analysisRequired;
	if (status === "paused") return EXIT.paused;
	if (status === "blocked") return EXIT.blocked;
	if (["paywall", "geo_restriction", "legal_restriction", "access_denied"].includes(reason)) return EXIT.blocked;
	if (["human-verification", "login-required", "authentication_required"].includes(reason)) return EXIT.paused;
	return EXIT.error;
}

#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import puppeteer from "puppeteer-core";
import { detectEnvironment } from "./lib/platform.js";

const args = process.argv.slice(2);
const profileArg = args.find((arg) => arg === "--profile" || arg.startsWith("--profile="));
const useCopiedProfile = Boolean(profileArg);
const fresh = args.includes("--fresh");
const reset = args.includes("--reset");
const invalid = args.filter(
	(arg) =>
		arg !== "--profile" &&
		arg !== "--fresh" &&
		arg !== "--reset" &&
		!arg.startsWith("--profile="),
);

if (invalid.length > 0 || args.includes("--help")) {
	console.log("Usage: browser-start.js [--fresh] [--profile[=<name>]] [--reset]");
	console.log("\nOptions:");
	console.log("  (default)         Launch the persistent headed Chrome profile (keeps logins)");
	console.log("  --fresh           Launch a clean isolated profile with no saved logins");
	console.log("  --profile         Copy the last used Chrome profile into an isolated dir");
	console.log("  --profile=<name>  Copy a named profile, such as 'Profile 1'");
	console.log("  --reset           Reset the selected profile directory before launch");
	process.exit(args.includes("--help") ? 0 : 1);
}

if (fresh && useCopiedProfile) {
	console.error("Use either --fresh or --profile, not both.");
	process.exit(1);
}

const PORT = Number(process.env.BROWSER_TOOLS_PORT || 9222);
const environment = detectEnvironment();
const CACHE_ROOT = environment.cacheRoot;

const mode = useCopiedProfile ? "profile-copy" : fresh ? "fresh-profile" : "persistent-profile";
const USER_DATA_DIR = path.join(CACHE_ROOT, mode);
const CHROME_DATA_DIR = environment.chromeDataDir;
const chromeCandidates = environment.chromeCandidates;
const CHROME_BINARY = chromeCandidates.find((candidate) => fs.existsSync(candidate)) || chromeCandidates[0];

const excludedProfileEntries = new Set([
	"Cache", "Code Cache", "GPUCache", "Sessions", "Crashpad", "GrShaderCache", "ShaderCache",
]);

function copyProfileDirectory(source, destination) {
	let skipped = 0;
	for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
		if (excludedProfileEntries.has(entry.name) || entry.name.startsWith("Singleton")) continue;
		const sourcePath = path.join(source, entry.name);
		const destinationPath = path.join(destination, entry.name);
		try {
			if (entry.isDirectory()) {
				fs.mkdirSync(destinationPath, { recursive: true });
				skipped += copyProfileDirectory(sourcePath, destinationPath);
			} else if (entry.isFile()) {
				fs.copyFileSync(sourcePath, destinationPath);
			}
		} catch (error) {
			if (!["EBUSY", "EACCES", "EPERM"].includes(error.code)) throw error;
			skipped += 1;
		}
	}
	return skipped;
}

try {
	const browser = await puppeteer.connect({
		browserURL: `http://127.0.0.1:${PORT}`,
		defaultViewport: null,
	});
	await browser.disconnect();
	console.log(`Chrome is already running on port ${PORT}.`);
	process.exit(0);
} catch {}

if (!CHROME_BINARY || !fs.existsSync(CHROME_BINARY)) {
	console.error(`Chrome executable not found for ${environment.platformName}.`);
	console.error("Set BROWSER_TOOLS_CHROME to the Chrome executable path.");
	process.exit(1);
}

if (reset) fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(USER_DATA_DIR, { recursive: true });

let profileName = "Default";

if (useCopiedProfile) {
	if (!CHROME_DATA_DIR || !fs.existsSync(CHROME_DATA_DIR)) {
		console.error(`Chrome profile directory not found: ${CHROME_DATA_DIR}`);
		console.error("Set BROWSER_TOOLS_CHROME_DATA_DIR to the Chrome profile root.");
		process.exit(1);
	}
	const explicitName = profileArg.includes("=") ? profileArg.slice(profileArg.indexOf("=") + 1) : "";
	try {
		const localState = JSON.parse(fs.readFileSync(path.join(CHROME_DATA_DIR, "Local State"), "utf8"));
		profileName = explicitName || localState.profile?.last_used || "Default";
		fs.copyFileSync(path.join(CHROME_DATA_DIR, "Local State"), path.join(USER_DATA_DIR, "Local State"));
	} catch (error) {
		console.error(`Could not read Chrome Local State: ${error.message}`);
		process.exit(1);
	}

	const sourceProfile = path.join(CHROME_DATA_DIR, profileName);
	if (!fs.existsSync(sourceProfile)) {
		console.error(`Chrome profile not found: ${sourceProfile}`);
		process.exit(1);
	}

	console.log(`Copying Chrome profile '${profileName}' into an isolated local profile...`);
	const destinationProfile = path.join(USER_DATA_DIR, profileName);
	fs.rmSync(destinationProfile, { recursive: true, force: true });
	fs.mkdirSync(destinationProfile, { recursive: true });
	try {
		const skipped = copyProfileDirectory(sourceProfile, destinationProfile);
		if (skipped > 0) console.warn(`Skipped ${skipped} locked profile file(s). Close regular Chrome and retry with --reset for the most complete copy.`);
	} catch (error) {
		console.error(`Could not copy the Chrome profile: ${error.message}`);
		process.exit(1);
	}
}

for (const name of ["SingletonLock", "SingletonSocket", "SingletonCookie"]) {
	fs.rmSync(path.join(USER_DATA_DIR, name), { force: true });
}

const isFirstPersistent =
	mode === "persistent-profile" && !fs.existsSync(path.join(USER_DATA_DIR, "Default", "Preferences"));

spawn(
	CHROME_BINARY,
	[
		`--remote-debugging-port=${PORT}`,
		`--user-data-dir=${USER_DATA_DIR}`,
		...(useCopiedProfile ? [`--profile-directory=${profileName}`] : []),
		"--no-first-run",
		"--no-default-browser-check",
	],
	{ detached: true, stdio: "ignore" },
).unref();

let connected = false;
for (let i = 0; i < 30; i++) {
	try {
		const browser = await puppeteer.connect({
			browserURL: `http://127.0.0.1:${PORT}`,
			defaultViewport: null,
		});
		await browser.disconnect();
		connected = true;
		break;
	} catch {
		await new Promise((r) => setTimeout(r, 500));
	}
}

if (!connected) {
	console.error(`Failed to connect to Chrome on port ${PORT}.`);
	process.exit(1);
}

if (mode === "persistent-profile") {
	console.log(`Chrome started on port ${PORT} with persistent profile.`);
	if (isFirstPersistent) {
		console.log("First run: log into sites you need in this window; sessions will be reused next time.");
	}
} else if (useCopiedProfile) {
	console.log(`Chrome started on port ${PORT} with copied profile '${profileName}'.`);
} else {
	console.log(`Chrome started on port ${PORT} with a fresh isolated profile.`);
}

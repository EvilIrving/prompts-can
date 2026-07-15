#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import puppeteer from "puppeteer-core";

const args = process.argv.slice(2);
const profileArg = args.find((arg) => arg === "--profile" || arg.startsWith("--profile="));
const useProfile = Boolean(profileArg);
const reset = args.includes("--reset");
const invalid = args.filter((arg) => arg !== "--profile" && arg !== "--reset" && !arg.startsWith("--profile="));

if (invalid.length > 0 || args.includes("--help")) {
	console.log("Usage: browser-start.js [--profile[=<name>]] [--reset]");
	console.log("\nOptions:");
	console.log("  --profile         Copy the last used Chrome profile");
	console.log("  --profile=<name>  Copy a named profile, such as 'Profile 1'");
	console.log("  --reset           Reset the isolated browser profile before launch");
	process.exit(args.includes("--help") ? 0 : 1);
}

const PORT = Number(process.env.BROWSER_TOOLS_PORT || 9222);
const CACHE_ROOT = path.join(os.homedir(), ".cache", "browser-tools");
const USER_DATA_DIR = path.join(CACHE_ROOT, useProfile ? "profile-copy" : "fresh-profile");
const CHROME_DATA_DIR = process.env.BROWSER_TOOLS_CHROME_DATA_DIR || path.join(os.homedir(), "Library", "Application Support", "Google", "Chrome");
const CHROME_BINARY = process.env.BROWSER_TOOLS_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

try {
	const browser = await puppeteer.connect({
		browserURL: `http://127.0.0.1:${PORT}`,
		defaultViewport: null,
	});
	await browser.disconnect();
	console.log(`Chrome is already running on port ${PORT}.`);
	process.exit(0);
} catch {}

if (!fs.existsSync(CHROME_BINARY)) {
	console.error(`Chrome executable not found: ${CHROME_BINARY}`);
	console.error("Set BROWSER_TOOLS_CHROME to the Chrome executable path.");
	process.exit(1);
}

if (reset) fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(USER_DATA_DIR, { recursive: true });

let profileName = "Default";

if (useProfile) {
	if (!fs.existsSync(CHROME_DATA_DIR)) {
		console.error(`Chrome profile directory not found: ${CHROME_DATA_DIR}`);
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

	console.log(`Syncing Chrome profile '${profileName}' into an isolated local copy...`);
	fs.mkdirSync(path.join(USER_DATA_DIR, profileName), { recursive: true });
	const sync = spawnSync("rsync", [
		"-a", "--delete",
		"--exclude=Cache/", "--exclude=Code Cache/", "--exclude=GPUCache/", "--exclude=Sessions/",
		"--exclude=Crashpad/", "--exclude=Singleton*",
		`${sourceProfile}/`, `${path.join(USER_DATA_DIR, profileName)}/`,
	], { stdio: "inherit" });
	if (sync.status !== 0) {
		console.error("Could not copy the Chrome profile with rsync.");
		process.exit(1);
	}
}

for (const name of ["SingletonLock", "SingletonSocket", "SingletonCookie"]) {
	fs.rmSync(path.join(USER_DATA_DIR, name), { force: true });
}

spawn(
	CHROME_BINARY,
	[
		`--remote-debugging-port=${PORT}`,
		`--user-data-dir=${USER_DATA_DIR}`,
		...(useProfile ? [`--profile-directory=${profileName}`] : []),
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

console.log(`Chrome started on port ${PORT}${useProfile ? ` with copied profile '${profileName}'` : ""}.`);

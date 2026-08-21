import os from "node:os";
import path from "node:path";

const homeDir = os.homedir();

function platformDefaults(platform = process.platform) {
	switch (platform) {
		case "win32": {
			const localAppData = process.env.LOCALAPPDATA || path.join(homeDir, "AppData", "Local");
			return {
				name: "Windows",
				cacheRoot: path.join(localAppData, "browser-tools"),
				chromeDataDir: path.join(localAppData, "Google", "Chrome", "User Data"),
				chromeCandidates: [
					process.env.PROGRAMFILES && path.join(process.env.PROGRAMFILES, "Google", "Chrome", "Application", "chrome.exe"),
					process.env["PROGRAMFILES(X86)"] && path.join(process.env["PROGRAMFILES(X86)"], "Google", "Chrome", "Application", "chrome.exe"),
					path.join(localAppData, "Google", "Chrome", "Application", "chrome.exe"),
				],
			};
		}
		case "darwin":
			return {
				name: "macOS",
				cacheRoot: path.join(homeDir, "Library", "Caches", "browser-tools"),
				chromeDataDir: path.join(homeDir, "Library", "Application Support", "Google", "Chrome"),
				chromeCandidates: [
					"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
					path.join(homeDir, "Applications", "Google Chrome.app", "Contents", "MacOS", "Google Chrome"),
				],
			};
		case "linux": {
			const cacheHome = process.env.XDG_CACHE_HOME || path.join(homeDir, ".cache");
			const configHome = process.env.XDG_CONFIG_HOME || path.join(homeDir, ".config");
			return {
				name: "Linux",
				cacheRoot: path.join(cacheHome, "browser-tools"),
				chromeDataDir: path.join(configHome, "google-chrome"),
				chromeCandidates: [
					"/usr/bin/google-chrome",
					"/usr/bin/google-chrome-stable",
					"/opt/google/chrome/google-chrome",
				],
			};
		}
		default:
			return {
				name: platform,
				cacheRoot: path.join(homeDir, ".cache", "browser-tools"),
				chromeDataDir: "",
				chromeCandidates: [],
			};
	}
}

export function detectEnvironment() {
	const defaults = platformDefaults();
	return {
		platform: process.platform,
		platformName: defaults.name,
		cacheRoot: process.env.BROWSER_TOOLS_CACHE_DIR || defaults.cacheRoot,
		chromeDataDir: process.env.BROWSER_TOOLS_CHROME_DATA_DIR || defaults.chromeDataDir,
		chromeCandidates: [process.env.BROWSER_TOOLS_CHROME, ...defaults.chromeCandidates].filter(Boolean),
	};
}

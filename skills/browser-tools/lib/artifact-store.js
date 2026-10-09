import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { config } from "./config.js";

/**
 * Disk-backed artifacts so agents can pass paths instead of re-inlining huge trees.
 * Files live under the browser-tools cache root and are mode 0600.
 */

function artifactsRoot() {
	return path.join(config.cacheRoot, "artifacts");
}

export function ensureArtifactsDir() {
	const dir = artifactsRoot();
	fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
	return dir;
}

export function writeArtifact(kind, text, options = {}) {
	const dir = ensureArtifactsDir();
	const id = `${kind}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
	const ext = options.ext || "txt";
	const filePath = path.join(dir, `${id}.${ext}`);
	fs.writeFileSync(filePath, text ?? "", { encoding: "utf8", mode: 0o600 });
	return {
		id,
		kind,
		path: filePath,
		bytes: Buffer.byteLength(text ?? "", "utf8"),
		createdAt: new Date().toISOString(),
	};
}

export function readArtifact(filePath, options = {}) {
	const maxChars = options.maxChars ?? config.maxOutputChars;
	const raw = fs.readFileSync(filePath, "utf8");
	if (raw.length <= maxChars) return { content: raw, truncated: false, path: filePath };
	return {
		content: `${raw.slice(0, maxChars)}\n\n[TRUNCATED: artifact exceeds ${maxChars} chars]`,
		truncated: true,
		path: filePath,
	};
}

/** Keep only the newest N artifacts to avoid unbounded growth. */
export function pruneArtifacts(keep = 40) {
	const dir = artifactsRoot();
	if (!fs.existsSync(dir)) return 0;
	const files = fs
		.readdirSync(dir)
		.map((name) => {
			const full = path.join(dir, name);
			const st = fs.statSync(full);
			return { full, mtime: st.mtimeMs };
		})
		.sort((a, b) => b.mtime - a.mtime);
	let removed = 0;
	for (const file of files.slice(keep)) {
		fs.rmSync(file.full, { force: true });
		removed += 1;
	}
	return removed;
}

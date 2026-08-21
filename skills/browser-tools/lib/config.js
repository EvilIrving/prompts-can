import path from "node:path";
import { detectEnvironment } from "./platform.js";

const PORT = Number(process.env.BROWSER_TOOLS_PORT || 9222);
const HOST = process.env.BROWSER_TOOLS_HOST || "127.0.0.1";
const environment = detectEnvironment();
const CACHE_ROOT = environment.cacheRoot;

export const config = {
	port: PORT,
	host: HOST,
	browserURL: process.env.BROWSER_TOOLS_URL || `http://${HOST}:${PORT}`,
	connectTimeoutMs: Number(process.env.BROWSER_TOOLS_CONNECT_TIMEOUT_MS || 5000),
	commandTimeoutMs: Number(process.env.BROWSER_TOOLS_COMMAND_TIMEOUT_MS || 40000),
	maxOutputChars: Number(process.env.BROWSER_TOOLS_MAX_OUTPUT_CHARS || 50000),
	maxEvalDepth: Number(process.env.BROWSER_TOOLS_MAX_EVAL_DEPTH || 5),
	maxEvalArrayItems: Number(process.env.BROWSER_TOOLS_MAX_EVAL_ARRAY_ITEMS || 100),
	cacheRoot: CACHE_ROOT,
	researchStateFile: path.join(CACHE_ROOT, "research-session.json"),
};

export default config;

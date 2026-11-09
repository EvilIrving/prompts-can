/**
 * Token speed — minimal live tokens/sec display in the footer status line.
 *
 * Plain text, no icons: "42 t/s · 1.2k tok"
 * Live while streaming (estimated from deltas, or real usage when the
 * provider reports it mid-stream), final number from actual usage.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const STATUS_KEY = "token-speed";
const PAINT_INTERVAL_MS = 100;
const MIN_ELAPSED_S = 0.1;

function formatTokens(n: number): string {
	return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`;
}

export default function (pi: ExtensionAPI) {
	// per-assistant-message streaming state
	let asciiLen = 0; // ascii-ish chars streamed
	let cjkLen = 0; // CJK chars streamed
	let genStart = 0; // timestamp of first delta
	let smoothed = 0; // smoothed tps
	let lastPaint = 0;

	const reset = () => {
		asciiLen = 0;
		cjkLen = 0;
		genStart = 0;
		smoothed = 0;
		lastPaint = 0;
	};

	const estimateTokens = () => asciiLen / 4.8 + cjkLen / 1.22;

	const speedNow = (realTokens?: number): number => {
		const elapsed = (Date.now() - genStart) / 1000;
		if (elapsed < MIN_ELAPSED_S) return 0;
		const tokens = realTokens && realTokens > 0 ? realTokens : estimateTokens();
		if (tokens <= 0) return 0;
		return tokens / elapsed;
	};

	const paint = (ctx: any, tps: number, realTokens?: number) => {
		if (tps <= 0) return;
		const tokens = realTokens && realTokens > 0 ? realTokens : estimateTokens();
		if (tokens <= 0) return;
		ctx.ui.setStatus(STATUS_KEY, `${Math.round(tps)} t/s · ${formatTokens(tokens)} tok`);
	};

	pi.on("message_start", async (event) => {
		if (event.message.role === "assistant") reset();
	});

	pi.on("message_update", async (event, ctx) => {
		if (event.message.role !== "assistant") return;

		const e = event.assistantMessageEvent;
		if (
			(e?.type === "text_delta" || e?.type === "thinking_delta" || e?.type === "toolcall_delta") &&
			e.delta
		) {
			if (!genStart) genStart = Date.now();
			for (let i = 0; i < e.delta.length; i++) {
				if (e.delta.charCodeAt(i) >= 0x2e80) cjkLen++;
				else asciiLen++;
			}
		}

		const now = Date.now();
		if (now - lastPaint < PAINT_INTERVAL_MS) return;
		lastPaint = now;

		const real = event.message.usage?.output;
		const raw = speedNow(real);
		if (raw <= 0) return;
		smoothed = smoothed > 0 ? 0.15 * raw + 0.85 * smoothed : raw;
		paint(ctx, smoothed, real);
	});

	pi.on("message_end", async (event, ctx) => {
		if (event.message.role !== "assistant") return;

		const real = event.message.usage?.output;
		if (real && real > 0 && genStart) {
			// authoritative: real usage over the same generation window
			const elapsed = Math.max((Date.now() - genStart) / 1000, MIN_ELAPSED_S);
			paint(ctx, real / elapsed, real);
		}
	});
}

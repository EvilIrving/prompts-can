#!/usr/bin/env node

/**
 * Primary research entry: open/resume/status with barrier detection + article extract.
 * Human-in-the-loop for login/captcha; never bypass paywalls.
 */

import { detectBarrier } from "./lib/barrier-detection.js";
import { config } from "./lib/config.js";
import {
	withBrowser,
	resolvePage,
	getTargetId,
	captureOuterHtml,
	waitForStableDom,
	readResearchState,
	writeResearchState,
	SessionError,
	listTargets,
} from "./lib/session.js";
import {
	parseCommonFlags,
	failure,
	emitJson,
	EXIT,
	exitForBarrier,
} from "./lib/result.js";
import { extractArticle, extractText, extractOutline } from "./lib/extract.js";
import { writeArtifact, pruneArtifacts } from "./lib/artifact-store.js";

const flags = parseCommonFlags(process.argv.slice(2));
let command = flags.rest[0];
let url = flags.rest[1];

if (command?.startsWith("http://") || command?.startsWith("https://")) {
	url = command;
	command = "open";
}

if (!command || flags.help || command === "help") {
	console.log("Usage:");
	console.log("  browser-research.js open <url> [--json] [--target <id>] [--extract article|text|outline]");
	console.log("  browser-research.js resume [--json] [--target <id>] [--extract article|text|outline]");
	console.log("  browser-research.js status [--json] [--target <id>]");
	console.log("  browser-research.js <url> [--json]");
	console.log("\nPrimary tool for CDP-backed research when fetch is not enough.");
	console.log("Ready results return readable markdown/text only — never raw DOM/HTML.");
	console.log("STATUS PAUSED (exit 2): current target awaits user direction; other targets remain available.");
	console.log("STATUS ANALYSIS_REQUIRED (exit 4): inspect the live DOM and handle safe controls before asking the user.");
	console.log("STATUS BLOCKED (exit 3): policy or access restriction — do not bypass.");
	process.exit(0);
}

if (!new Set(["open", "resume", "status"]).has(command)) {
	const payload = failure("invalid_argument", `Unknown command: ${command}`);
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

if (command === "open" && !url) {
	const payload = failure("invalid_argument", "The open command requires a URL.");
	if (flags.json) emitJson(payload, EXIT.error);
	else console.error(payload.error.message);
	process.exit(EXIT.error);
}

function emitBarrier(result, pageUrl, targetInfo) {
	const blocked = result.status === "blocked";
	const paused = result.status === "paused";
	const analysisRequired = result.status === "analysis_required";
	const blockedDetails = {
		paywall: {
			code: "page_blocked_paywall",
			message: "Paywall detected. Do not bypass.",
			humanMessage: "The page is behind a paywall. Do not attempt to bypass it.",
		},
		geo_restriction: {
			code: "page_blocked_geo_restriction",
			message: "The site blocks access from the current country or region.",
			humanMessage: "The site is unavailable from the current country or region. Do not attempt to bypass the restriction.",
		},
		access_denied: {
			code: "page_blocked_access_denied",
			message: "The site denied access to the page.",
			humanMessage: "The site denied access. Do not retry the same browser path repeatedly.",
		},
		legal_restriction: {
			code: "page_blocked_legal_restriction",
			message: "The page is unavailable for legal reasons.",
			humanMessage: "The page is unavailable for legal reasons. Do not attempt to bypass the restriction.",
		},
	};
	const blockedDetail = blockedDetails[result.reason];
	const errorCodes = {
		"authentication_required": "page_paused_authentication_required",
		"human-verification": "page_paused_human_verification",
		"login-required": "page_paused_login_required",
		"rate_limited": "page_retry_rate_limited",
		"request_timeout": "page_retry_request_timeout",
		"service_unavailable": "page_retry_service_unavailable",
		"not_found": "page_unavailable_not_found",
		"gone": "page_unavailable_gone",
		"http_error": "page_unavailable_http_error",
		"no_content": "page_unavailable_no_content",
		"dns_error": "page_unavailable_dns_error",
		"tls_error": "page_unavailable_tls_error",
		"navigation_aborted": "page_unavailable_navigation_aborted",
		"navigation_timeout": "page_retry_navigation_timeout",
		"network_error": "page_retry_network_error",
		"navigation_error": "page_retry_navigation_error",
		"content_restricted": "page_analysis_required",
		"readable_content_missing": "page_unavailable_readable_content_missing",
	};
	const resumeCommand = targetInfo?.id
		? `node .\\browser-research.js resume --target ${targetInfo.id} --json`
		: "node .\\browser-research.js resume --json";
	const humanAction = paused ? {
		required: true,
		scope: "target",
		blocksOtherTargets: false,
		action: result.humanAction || "当前页面需要人工操作，已停止对此页面的自动操作并等待用户指令。",
		pageTitle: targetInfo?.title || result.title || "",
		url: pageUrl,
		targetId: targetInfo?.id || null,
		resumeCommand,
		instructions: [
			"只停止当前 target 的自动操作；不得因此阻塞其他 target 或整个任务。",
			result.humanAction || "当前页面需要人工操作才能继续读取。",
			"等待用户决定下一步；用户可以接管当前页，也可以要求先继续其他工作。",
			"除非用户明确要求，否则不要关闭、放弃当前页，也不要把一次指令扩展到其他页面。",
		],
	} : null;
	const inspectCommand = targetInfo?.id
		? `node .\\browser-page.js interactive --target ${targetInfo.id} --json`
		: "node .\\browser-page.js interactive --json";
	const interactionAction = analysisRequired ? {
		required: true,
		scope: "target",
		summary: result.analysis?.summary || "目标内容尚不可读，需要分析当前页面的实时 DOM。",
		targetId: targetInfo?.id || null,
		inspectCommand,
		instructions: [
			"读取当前 target 的交互树，判断限制内容读取的实际原因。",
			"如果存在明确、安全的关闭、拒绝、稍后、展开或继续阅读控件，可以操作一次后重新检查。",
			"如果操作需要凭据、验证码、身份确认或用户作出实质决定，停止当前 target 并说明需要用户完成的具体动作。",
			"不要猜测坐标，不要绕过付费墙或访问控制。",
		],
	} : null;
	const payload = {
		ok: false,
		command: "research",
		status: result.status,
		reason: result.reason,
		url: pageUrl,
		target: targetInfo,
		title: result.title,
		textLength: result.textLength,
		content: result.contentEvidence,
		httpStatus: result.httpStatus,
		retryAfter: result.retryAfter,
		navigationError: result.navigationError,
		error: {
			code: blockedDetail?.code || errorCodes[result.reason]
				|| (paused ? "page_paused_human_action_required" : analysisRequired ? "page_analysis_required" : "page_unavailable"),
			message: blockedDetail?.message || (paused
				? `Current target requires human action: ${result.reason}. Await user direction; resume this target only after the user completes the required action.`
				: analysisRequired
					? "Target content is not yet readable. Inspect the live DOM and handle only clearly safe controls."
				: `Page is not currently readable: ${result.reason}.`),
			retryable: paused || analysisRequired || result.status === "retry_later",
		},
		...(humanAction ? { humanAction } : {}),
		...(interactionAction ? { interactionAction } : {}),
	};
	const exitCode = exitForBarrier(result.reason, result.status);
	if (flags.json) {
		emitJson(payload, exitCode);
	} else if (blocked) {
		console.log(`STATUS: BLOCKED\nREASON: ${result.reason}\nURL: ${pageUrl}`);
		console.log(blockedDetail?.humanMessage || "The page is blocked. Do not attempt to bypass it.");
		process.exitCode = exitCode;
	} else if (paused) {
		console.log(`STATUS: PAUSED\nREASON: ${result.reason}\nURL: ${pageUrl}`);
		console.log(`ACTION: ${humanAction.action}`);
		console.log("SCOPE: current target only; other targets remain available");
		console.log("等待用户决定如何处理当前页面和后续任务。用户完成所需操作后，可恢复当前 target。");
		console.log(`RESUME: ${resumeCommand}`);
		if (targetInfo?.id) console.log(`TARGET: ${targetInfo.id}`);
		process.exitCode = exitCode;
	} else if (analysisRequired) {
		console.log(`STATUS: ANALYSIS_REQUIRED\nREASON: ${result.reason}\nURL: ${pageUrl}`);
		console.log(`ANALYSIS: ${interactionAction.summary}`);
		console.log(`INSPECT: ${inspectCommand}`);
		if (targetInfo?.id) console.log(`TARGET: ${targetInfo.id}`);
		process.exitCode = exitCode;
	} else {
		console.log(`STATUS: ${result.status.toUpperCase()}\nREASON: ${result.reason}\nURL: ${pageUrl}`);
		if (result.httpStatus) console.log(`HTTP_STATUS: ${result.httpStatus}`);
		if (result.retryAfter) console.log(`RETRY_AFTER: ${result.retryAfter}`);
		process.exitCode = exitCode;
	}
}

try {
	await withBrowser(async (browser) => {
		let page;
		let targetInfo;
		let navigationResponse = null;
		let navigationError = null;

		if (command === "open") {
			if (flags.target) {
				const resolved = await resolvePage(browser, { target: flags.target });
				page = resolved.page;
				targetInfo = resolved.target;
			} else {
				const targets = await listTargets(browser);
				const blank = targets.find((t) => t.url === "about:blank");
				page = blank?._page || (await browser.newPage());
			}
			let observedMainResponse = null;
			const observeResponse = (response) => {
				if (response.request().isNavigationRequest() && response.frame() === page.mainFrame()) observedMainResponse = response;
			};
			page.on("response", observeResponse);
			try {
				navigationResponse = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
			} catch (error) {
				navigationError = `${error.name}: ${error.message}`;
				navigationResponse = observedMainResponse;
			} finally {
				page.off("response", observeResponse);
			}
		} else {
			const resolved = await resolvePage(browser, {
				target: flags.target,
				url: flags.url,
				title: flags.title,
				preferResearchState: true,
				allowLastIfSingle: true,
			});
			page = resolved.page;
			targetInfo = resolved.target;
		}

		await page.bringToFront().catch(() => {});
		await waitForStableDom(page);
		const browserPageUrl = page.url();
		const pageUrl = command === "open" && (browserPageUrl === "about:blank" || browserPageUrl.startsWith("chrome-error://"))
			? (navigationResponse?.url() || url)
			: browserPageUrl;
		const currentTargetId = await getTargetId(page);
		targetInfo = {
			id: currentTargetId,
			url: pageUrl,
			title: await page.title().catch(() => ""),
			type: "page",
		};
		const previousState = readResearchState();
		const responseInfo = navigationResponse ? {
			httpStatus: navigationResponse.status(),
			retryAfter: navigationResponse.headers()["retry-after"] || null,
			navigationError,
		} : previousState?.url === pageUrl ? {
			httpStatus: previousState.httpStatus || null,
			retryAfter: previousState.retryAfter || null,
			navigationError: navigationError || previousState.navigationError || null,
		} : { navigationError };
		writeResearchState({
			targetId: currentTargetId,
			url: pageUrl,
			httpStatus: responseInfo.httpStatus || null,
			retryAfter: responseInfo.retryAfter || null,
			navigationError: responseInfo.navigationError || null,
			updatedAt: new Date().toISOString(),
		});

		const html = await captureOuterHtml(page);
		const barrier = detectBarrier(html, pageUrl, responseInfo);

		if (command === "status") {
			if (flags.json) {
				emitJson(
					{
						ok: true,
						command: "research",
						status: barrier.status,
						reason: barrier.reason,
						url: pageUrl,
						title: barrier.title,
						textLength: barrier.textLength,
						content: barrier.contentEvidence,
						analysis: barrier.analysis || null,
						humanAction: barrier.humanAction || null,
						httpStatus: barrier.httpStatus,
						retryAfter: barrier.retryAfter,
						navigationError: barrier.navigationError,
						target: targetInfo,
					},
					EXIT.ok,
				);
			} else {
				console.log(
					`STATUS: ${barrier.status.toUpperCase()}\nREASON: ${barrier.reason || "none"}\nURL: ${pageUrl}`,
				);
				if (targetInfo.id) console.log(`TARGET: ${targetInfo.id}`);
			}
			return;
		}

		if (barrier.status !== "ready") {
			emitBarrier(barrier, pageUrl, targetInfo);
			return;
		}

		const argvAll = process.argv.slice(2);
		const take = (name, fallback = null) => {
			const i = argvAll.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
			if (i < 0) return fallback;
			const a = argvAll[i];
			return a.includes("=") ? a.slice(a.indexOf("=") + 1) : argvAll[i + 1] ?? fallback;
		};
		const extractMode = take("extract", "article");
		const sectionFilter = take("section") || take("query");
		const saveArtifact = argvAll.includes("--save") || argvAll.includes("--artifact");
		const extractors = { article: extractArticle, text: extractText, outline: extractOutline };
		const extractFn = extractors[extractMode] || extractArticle;
		const article = extractFn(html, pageUrl, {
			maxChars: config.maxOutputChars,
			wrap: true,
			filter: sectionFilter,
		});
		let artifact = null;
		if (saveArtifact) {
			artifact = writeArtifact("research", article.wrapped || article.content, { ext: "md" });
			pruneArtifacts(40);
		}

		if (flags.json) {
			emitJson(
				{
					ok: true,
					command: "research",
					status: "ready",
					url: pageUrl,
					title: article.title,
					content: saveArtifact ? undefined : article.content,
					wrapped: saveArtifact ? undefined : article.wrapped,
					preview: saveArtifact ? article.content.slice(0, 1200) : undefined,
					artifact,
					source: article.source,
					extract: extractMode,
					filter: article.filter || null,
					truncated: article.truncated,
					charCount: article.charCount,
					untrusted: true,
					blockedRawHtml: article.blockedRawHtml || false,
					target: targetInfo,
				},
				EXIT.ok,
			);
		} else {
			console.log(`URL: ${pageUrl}`);
			if (article.title) console.log(`Title: ${article.title}`);
			if (targetInfo.id) console.log(`TARGET: ${targetInfo.id}`);
			if (article.truncated) console.log(`(truncated to ${config.maxOutputChars} chars)`);
			if (artifact) console.log(`ARTIFACT: ${artifact.path}`);
			console.log("");
			console.log(
				saveArtifact
					? article.content.slice(0, 1200) + (article.content.length > 1200 ? "\n…" : "")
					: article.wrapped || article.content,
			);
		}
	});
} catch (error) {
	const code = error instanceof SessionError ? error.code : "execution_failed";
	const payload = failure(code, error.message, {
		...(error.extras || {}),
		retryable: error.retryable,
	});
	if (flags.json) emitJson(payload, EXIT.error);
	else {
		console.error(error.message);
		if (error.extras?.targets) {
			for (const t of error.extras.targets) console.error(`  ${t.id}  ${t.url}`);
		}
	}
	process.exit(EXIT.error);
}

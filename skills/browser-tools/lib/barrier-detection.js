import { JSDOM } from "jsdom";

function hasAny(document, selectors) {
	return selectors.some((selector) => document.querySelector(selector));
}

const RESTRICTION_CONTAINERS = [
	"dialog",
	"[role='dialog']",
	"[aria-modal='true']",
	"[class*='modal' i]",
	"[class*='popup' i]",
	"[class*='overlay' i]",
	"[class*='interstitial' i]",
	"[class*='gate' i]",
	"[class*='wall' i]",
	"[id*='modal' i]",
	"[id*='popup' i]",
	"[id*='overlay' i]",
	"[id*='interstitial' i]",
	"[id*='gate' i]",
	"[id*='wall' i]",
];

const CONTENT_SELECTORS = [
	"article",
	"main",
	"[role='main']",
	"[class*='article-body' i]",
	"[class*='articleBody' i]",
	"[class*='post-content' i]",
	"[class*='entry-content' i]",
	"[class*='content-body' i]",
];

function normalizedText(node) {
	return (node?.textContent || "").replace(/\s+/g, " ").trim();
}

function analyzeContent(document) {
	const semanticTextLength = Math.max(
		0,
		...CONTENT_SELECTORS.flatMap((selector) =>
			[...document.querySelectorAll(selector)].map((node) => normalizedText(node).length),
		),
	);
	const clone = document.cloneNode(true);
	clone
		.querySelectorAll([
			"script",
			"style",
			"noscript",
			"nav",
			"header",
			"footer",
			"aside",
			...RESTRICTION_CONTAINERS,
		].join(","))
		.forEach((node) => node.remove());
	const unobstructedTextLength = normalizedText(clone.body).length;
	const hasSemanticRoot = Boolean(document.querySelector("article, main, [role='main']"));
	// Short but real article/main bodies count as readable; empty shells do not.
	// Unobstructed body text alone is enough for simple pages (e.g. example.com).
	const readable =
		semanticTextLength >= 300 ||
		unobstructedTextLength >= 400 ||
		(hasSemanticRoot && semanticTextLength >= 20);
	return {
		semanticTextLength,
		unobstructedTextLength,
		hasSemanticRoot,
		readable,
	};
}

function analyzeRestrictions(document) {
	const containers = [...document.querySelectorAll(RESTRICTION_CONTAINERS.join(","))]
		.filter((node) => !node.hidden && node.getAttribute("aria-hidden") !== "true");
	const controls = containers.flatMap((container) =>
		[...container.querySelectorAll("button, a[href], input, select, textarea, [role='button']")],
	);
	const controlText = controls
		.map((node) => `${normalizedText(node)} ${node.getAttribute("aria-label") || ""} ${node.getAttribute("title") || ""}`)
		.join(" ")
		.toLowerCase();
	return {
		containerCount: containers.length,
		controlCount: controls.length,
		hasSafeLookingControl: /(close|dismiss|not now|maybe later|continue without|skip|accept|reject|关闭|取消|稍后|暂不|跳过|继续访问|我知道了|同意|接受|拒绝)/i.test(controlText),
	};
}

export function detectBarrier(html, pageUrl, response = {}) {
	const dom = new JSDOM(html, { url: pageUrl });
	const document = dom.window.document;
	const title = document.title.trim();
	const text = (document.body?.textContent || "").replace(/\s+/g, " ").trim();
	const lower = `${title} ${text}`.toLowerCase();
	const urlPath = new URL(pageUrl).pathname.toLowerCase();
	const httpStatus = Number(response.httpStatus) || null;
	const retryAfter = response.retryAfter || null;
	const navigationError = response.navigationError || null;
	const contentEvidence = analyzeContent(document);
	const restrictionEvidence = analyzeRestrictions(document);
	const result = (status, reason, extras = {}) => ({
		status,
		reason,
		title,
		textLength: text.length,
		contentEvidence,
		httpStatus,
		retryAfter,
		navigationError,
		...extras,
	});

	if ([204, 205].includes(httpStatus)) return result("unavailable", "no_content");

	const accessDeniedTitle = /^(403( error)?|access denied|forbidden|the request could not be satisfied|error: the request could not be satisfied)$/i.test(title);
	const geoRestrictionText = /(configured to block access from your country|not available in your (country|region)|unavailable in your (country|region)|content is not available in your (country|region)|由于所在(国家|地区)|当前(国家|地区).*(无法访问|不可用)|区域限制)/i.test(lower);
	if (geoRestrictionText && (accessDeniedTitle || text.length < 4000)) {
		return result("blocked", "geo_restriction");
	}

	const paywallSelector = hasAny(document, [
		"[class*='paywall' i]",
		"[id*='paywall' i]",
		"[data-testid*='paywall' i]",
		"[class*='subscription-wall' i]",
	]);
	const paywallText = /(subscribe to (continue|read)|subscription required|订阅后(继续|阅读)|付费后(继续|阅读)|仅限(付费|订阅)用户|会员专享文章|购买后阅读)/i.test(lower);
	if (paywallText || (paywallSelector && text.length < 4000)) {
		return result("blocked", "paywall");
	}

	const verificationSelector = hasAny(document, [
		"iframe[src*='captcha' i]",
		"iframe[src*='recaptcha' i]",
		"iframe[src*='turnstile' i]",
		"[class*='captcha' i]",
		"[id*='captcha' i]",
		"[data-sitekey]",
		"#challenge-form",
	]);
	const verificationText = /(verify you are human|checking your browser|security check|人机验证|安全验证|请完成验证|滑动验证|验证码)/i.test(lower);

	const hasPassword = Boolean(document.querySelector("input[type='password']"));
	const hasOneTimeCode = Boolean(document.querySelector("input[autocomplete='one-time-code'], input[name*='otp' i], input[name*='verification' i]"));
	const loginPath = /\/(login|signin|sign-in|auth)(\/|$)/i.test(urlPath);
	const loginWallText = /(登录后(继续|查看|阅读)|请先登录|sign in to continue|log in to continue|login to continue)/i.test(lower);

	const legalRestrictionText = /(unavailable for legal reasons|blocked due to legal restrictions|因法律原因不可用|依法禁止访问)/i.test(lower);
	if (httpStatus === 451 || (legalRestrictionText && text.length < 4000)) {
		return result("blocked", "legal_restriction");
	}

	const accessDeniedText = /(403 (error|forbidden)|access denied|request (has been )?blocked|you don't have permission to access|you do not have permission to access|error 1020|拒绝访问|无权访问|请求被拒绝)/i.test(lower);
	if (httpStatus === 403 || (accessDeniedTitle && accessDeniedText) || (accessDeniedText && text.length < 4000)) {
		return result("blocked", "access_denied");
	}

	if (httpStatus === 401) {
		return result("paused", "authentication_required", {
			humanAction: "服务器要求身份认证。如需继续当前页，需要用户在浏览器中完成站点要求的认证。",
		});
	}

	const rateLimitedText = /(too many requests|rate limit(ed| exceeded)|请求过于频繁|访问频率过高|请稍后再试)/i.test(lower);
	if (httpStatus === 429 || (rateLimitedText && text.length < 4000)) {
		return result("retry_later", "rate_limited");
	}

	const maintenanceText = /(service temporarily unavailable|temporarily unavailable|under maintenance|scheduled maintenance|网站维护中|系统维护中|服务暂时不可用)/i.test(lower);
	if ([408, 425, 500, 502, 503, 504].includes(httpStatus) || (maintenanceText && text.length < 4000)) {
		return result("retry_later", httpStatus === 408 ? "request_timeout" : "service_unavailable");
	}

	const notFoundText = /^(404|404 not found|page not found|not found|页面不存在|找不到页面)$/i.test(title)
		|| /(the page (you requested|you're looking for|you are looking for) (could not be found|doesn't exist|does not exist)|页面(已删除|不存在)|找不到您要访问的页面)/i.test(lower);
	if (httpStatus === 404 || (notFoundText && text.length < 4000)) return result("unavailable", "not_found");
	if (httpStatus === 410) return result("unavailable", "gone");
	if (httpStatus && httpStatus >= 400) return result("unavailable", "http_error");

	if (navigationError) {
		if (/ERR_NAME_NOT_RESOLVED/i.test(navigationError)) return result("unavailable", "dns_error");
		if (/ERR_CERT_|ERR_SSL_/i.test(navigationError)) return result("unavailable", "tls_error");
		if (/ERR_TIMED_OUT|TimeoutError/i.test(navigationError)) return result("retry_later", "navigation_timeout");
		if (/ERR_CONNECTION_(RESET|REFUSED|CLOSED)|ERR_NETWORK_CHANGED|ERR_INTERNET_DISCONNECTED/i.test(navigationError)) return result("retry_later", "network_error");
		if (/ERR_ABORTED/i.test(navigationError)) return result("unavailable", "navigation_aborted");
		return result("retry_later", "navigation_error");
	}

	if (!contentEvidence.readable && restrictionEvidence.hasSafeLookingControl) {
		return result("analysis_required", "content_restricted", {
			analysis: {
				summary: "目标内容尚不可读，页面存在可能用于关闭遮挡或继续访问的控件。读取交互树后再决定是否安全点击。",
				...restrictionEvidence,
			},
		});
	}

	if (!contentEvidence.readable && (verificationText || verificationSelector)) {
		return result("paused", "human-verification", {
			humanAction: "页面要求人工验证。如需继续当前页，需要用户在浏览器中完成页面显示的验证。",
		});
	}

	if (!contentEvidence.readable && (loginPath || loginWallText || hasPassword || hasOneTimeCode)) {
		if (hasOneTimeCode) {
			return result("paused", "authentication_required", {
				humanAction: "目标内容当前不可读，页面要求短信/一次性验证码。如需继续当前页，需要用户在浏览器中完成验证。",
			});
		}
		return result("paused", "login-required", {
			humanAction: "目标内容当前不可读，页面要求登录。如需继续当前页，需要用户在浏览器中完成登录。",
		});
	}

	const pageControlCount = document.querySelectorAll("button, a[href], input, select, textarea, [role='button']").length;
	// Ordinary links on an already-substantial page must not force analysis_required.
	// Thin pages with controls/overlays still need a DOM pass.
	const needsControlAnalysis =
		restrictionEvidence.containerCount > 0 ||
		(pageControlCount > 0 && contentEvidence.unobstructedTextLength < 300);
	if (!contentEvidence.readable && needsControlAnalysis && text.length < 4000) {
		return result("analysis_required", "content_restricted", {
			analysis: {
				summary: "目标内容尚不可读，页面包含限制层或交互控件。应分析实时 DOM，能安全处理则继续操作，需要用户时再请求协助。",
				...restrictionEvidence,
				pageControlCount,
			},
		});
	}

	if (text.length < 40 && !contentEvidence.readable) {
		return result("unavailable", "readable_content_missing");
	}

	return result("ready", null);
}

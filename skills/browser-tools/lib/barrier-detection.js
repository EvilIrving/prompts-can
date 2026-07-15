import { JSDOM } from "jsdom";

function hasAny(document, selectors) {
	return selectors.some((selector) => document.querySelector(selector));
}

export function detectBarrier(html, pageUrl) {
	const dom = new JSDOM(html, { url: pageUrl });
	const document = dom.window.document;
	const title = document.title.trim();
	const text = (document.body?.textContent || "").replace(/\s+/g, " ").trim();
	const lower = `${title} ${text}`.toLowerCase();
	const urlPath = new URL(pageUrl).pathname.toLowerCase();

	const paywallSelector = hasAny(document, [
		"[class*='paywall' i]",
		"[id*='paywall' i]",
		"[data-testid*='paywall' i]",
		"[class*='subscription-wall' i]",
	]);
	const paywallText = /(subscribe to (continue|read)|subscription required|订阅后(继续|阅读)|付费后(继续|阅读)|仅限(付费|订阅)用户|会员专享文章|购买后阅读)/i.test(lower);
	if (paywallText || (paywallSelector && text.length < 4000)) {
		return { status: "blocked", reason: "paywall", title, textLength: text.length };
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
	if (verificationText || (verificationSelector && text.length < 4000)) {
		return { status: "paused", reason: "human-verification", title, textLength: text.length };
	}

	const hasPassword = Boolean(document.querySelector("input[type='password']"));
	const loginPath = /\/(login|signin|sign-in|auth)(\/|$)/i.test(urlPath);
	const loginWallText = /(登录后(继续|查看|阅读)|请先登录|sign in to continue|log in to continue|login to continue)/i.test(lower);
	if (loginPath || loginWallText || (hasPassword && text.length < 2000)) {
		return { status: "paused", reason: "login-required", title, textLength: text.length };
	}

	return { status: "ready", reason: null, title, textLength: text.length };
}

#!/usr/bin/env node
/**
 * zhipin-cdp-scraper.mjs — BOSS 直聘岗位抓取（Chrome CDP）
 *
 * 【本文件即说明书】可与 browser-tools 一起拷走使用。
 *
 * 意图:
 *   连接本机已登录 Chrome（默认 :9222），在 zhipin 页面上下文 fetch，
 *   继承真实 Cookie / TLS / __zp_stoken__，避免纯 requests 风控。
 *
 * 依赖:
 *   - Node.js
 *   - puppeteer-core（仓库 skills/browser-tools/node_modules 或全局 skill 路径）
 *     在 ../../skills/browser-tools 目录: npm install
 *   - Chrome 以远程调试已启动并登录 BOSS
 *
 * 前置:
 *   node ../../skills/browser-tools/browser-start.js --profile
 *   在弹出的 Chrome 里登录 zhipin.com
 *
 * 用法:
 *   node zhipin-cdp-scraper.mjs --check
 *   node zhipin-cdp-scraper.mjs --category frontend --pages 2 --max-jobs 30
 *   node zhipin-cdp-scraper.mjs --category aigc --pages 2 --max-jobs 30
 *   node zhipin-cdp-scraper.mjs --category all --pages 1 --max-jobs 15
 *   # 或: python3 zhipin-job-scraper.py ...（转发到本脚本）
 *
 * 故障:
 *   · 找不到 puppeteer-core → cd ../../skills/browser-tools && npm install
 *   · 连不上 :9222 → 先 browser-start.js；检查端口占用
 *   · 未登录 / code 35/36/37 → 在调试 Chrome 中重新登录；过验证码
 *   · 验证码暂停 → 浏览器里手动完成后回车继续
 *   · 仅本机学习/自用；遵守网站条款与当地法律
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadPuppeteer() {
	const candidates = [
		path.join(__dirname, "..", "..", "skills", "browser-tools", "node_modules", "puppeteer-core"),
		path.join(process.env.HOME || "", ".agents/skills/browser-tools/node_modules/puppeteer-core"),
		path.join(process.env.HOME || "", ".claude/skills/browser-tools/node_modules/puppeteer-core"),
		"puppeteer-core",
	];
	const require = createRequire(import.meta.url);
	for (const candidate of candidates) {
		try {
			return require(candidate);
		} catch {
			/* next */
		}
	}
	throw new Error("找不到 puppeteer-core。请在 skills/browser-tools 目录执行 npm install。");
}

const puppeteer = loadPuppeteer();

const PORT = Number(process.env.BROWSER_TOOLS_PORT || 9222);
const BROWSER_URL = `http://127.0.0.1:${PORT}`;
const CITY_SHANGHAI = "101020100";
const CITY_NATIONWIDE = "100010000";
const CITY_ALIASES = {
	shanghai: CITY_SHANGHAI,
	上海: CITY_SHANGHAI,
	nationwide: CITY_NATIONWIDE,
	national: CITY_NATIONWIDE,
	全国: CITY_NATIONWIDE,
	all: CITY_NATIONWIDE,
};

const OUTPUT_DIR = path.join(__dirname, "output");

function resolveCity(input) {
	const raw = String(input || CITY_SHANGHAI).trim();
	const lower = raw.toLowerCase();
	if (CITY_ALIASES[raw] || CITY_ALIASES[lower]) {
		const code = CITY_ALIASES[raw] || CITY_ALIASES[lower];
		const slug = code === CITY_SHANGHAI ? "shanghai" : "nationwide";
		return { code, slug, label: slug === "shanghai" ? "上海" : "全国" };
	}
	if (/^\d+$/.test(raw)) {
		const slug = raw === CITY_SHANGHAI ? "shanghai" : raw === CITY_NATIONWIDE ? "nationwide" : raw;
		const label = slug === "shanghai" ? "上海" : slug === "nationwide" ? "全国" : raw;
		return { code: raw, slug, label };
	}
	throw new Error(`未知城市: ${raw}（可用 shanghai / nationwide / 城市码）`);
}

function workUrlFor(cityCode, query = "AIGC") {
	// 必须用 /web/geek/jobs（复数）。/web/geek/job 单数会被站点踢回 /shanghai/?seoRefer=index
	return `https://www.zhipin.com/web/geek/jobs?query=${encodeURIComponent(query)}&city=${cityCode}`;
}

function outputPath(categoryKey, citySlug) {
	return path.join(OUTPUT_DIR, `${categoryKey}-${citySlug}-jobs.json`);
}
const CATEGORIES = {
	frontend: {
		label: "前端",
		queries: ["前端开发工程师", "Web前端", "前端工程师"],
	},
	aigc: {
		label: "AIGC/模型相关",
		queries: ["AIGC", "大模型应用", "AI工程师", "LLM应用开发", "AI Agent"],
	},
};

const RISK_CODES = new Set([31, 32, 35, 36, 37]);

function parseArgs(argv) {
	const args = {
		check: false,
		category: "aigc",
		pages: 10,
		pageSize: 15,
		maxJobs: 100,
		city: "shanghai",
		delayDetailMin: 8,
		delayDetailMax: 15,
		delayPageMin: 10,
		delayPageMax: 18,
		batchSize: 12,
		batchRestMin: 60,
		batchRestMax: 120,
		detail: true,
		help: false,
	};

	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		const next = () => argv[++i];
		if (a === "--check") args.check = true;
		else if (a === "--category") args.category = next();
		else if (a === "--pages") args.pages = Number(next());
		else if (a === "--page-size") args.pageSize = Number(next());
		else if (a === "--max-jobs") args.maxJobs = Number(next());
		else if (a === "--city") args.city = next();
		else if (a === "--no-detail") args.detail = false;
		else if (a === "--help" || a === "-h") args.help = true;
		else throw new Error(`未知参数: ${a}`);
	}
	args.cityInfo = resolveCity(args.city);
	args.cityCode = args.cityInfo.code;
	args.citySlug = args.cityInfo.slug;
	args.workUrl = workUrlFor(args.cityCode);
	return args;
}

function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function randInt(min, max) {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function sleepRandom(minSec, maxSec, label = "") {
	const sec = randInt(minSec, maxSec);
	if (label) console.log(`  ⏳ ${label}，等待 ${sec}s`);
	await sleep(sec * 1000);
}

function ask(question) {
	const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
	return new Promise((resolve) => {
		rl.question(question, (answer) => {
			rl.close();
			resolve(answer.trim());
		});
	});
}

async function connectBrowser() {
	try {
		return await puppeteer.connect({
			browserURL: BROWSER_URL,
			defaultViewport: null,
		});
	} catch (error) {
		console.error(`无法连接 Chrome CDP: ${BROWSER_URL}`);
		console.error(error.message);
		console.error("请先运行: node ../../skills/browser-tools/browser-start.js --profile");
		process.exit(1);
	}
}

function isSeoLanding(url) {
	if (!url) return true;
	if (/[?&]seoRefer=/.test(url)) return true;
	if (/\/shanghai\/?/i.test(url) && !url.includes("/web/geek")) return true;
	// 城市 SEO 落地页：/beijing/ /hangzhou/ 等（单段路径）
	if (/^https:\/\/www\.zhipin\.com\/[a-z]{2,}\/?(\?|$)/i.test(url)) return true;
	return false;
}

function isUsableZhipinPage(page) {
	try {
		const url = page.url();
		if (!/^https:\/\/www\.zhipin\.com(\/|$)/.test(url)) return false;
		if (url.includes("socket-worker")) return false;
		if (isSeoLanding(url)) return false;
		// 只要稳定的求职 SPA：/web/geek/jobs 或 /web/geek/job（极少）
		return /\/web\/geek\//.test(url);
	} catch {
		return false;
	}
}

async function listPageUrls(browser) {
	const pages = await browser.pages();
	return pages.map((p) => {
		try {
			return p.url();
		} catch {
			return "(dead)";
		}
	});
}

async function resolveZhipinPage(browser) {
	const pages = await browser.pages();
	// 优先 jobs 复数页（更不容易被踢回 SEO）
	return (
		pages.find((p) => {
			try {
				return isUsableZhipinPage(p) && p.url().includes("/web/geek/jobs");
			} catch {
				return false;
			}
		}) ||
		pages.find((p) => isUsableZhipinPage(p)) ||
		null
	);
}

/**
 * 只附着你已经打开的求职页。
 * 禁止 createTarget / goto：新建 /web/geek/job 会被重定向到 SEO，还会弄丢你的标签。
 */
async function getZhipinPage(browser, _workUrl) {
	const page = await resolveZhipinPage(browser);
	if (!page) {
		const urls = await listPageUrls(browser);
		throw new Error(
			[
				"没有可用的 /web/geek/jobs 标签。",
				"请在 CDP Chrome 里打开职位列表页（地址需包含 /web/geek/jobs），然后重新运行。",
				"不要停在 /shanghai/?seoRefer=index。",
				`当前标签: ${urls.filter((u) => u.includes("zhipin")).join(" | ") || "(无)"}`,
			].join("\n"),
		);
	}

	const url = page.url();
	if (isSeoLanding(url)) {
		throw new Error(`选中的仍是 SEO 页，拒绝使用: ${url}`);
	}

	// 不 bringToFront、不 goto，避免触发站点跳回 SEO
	console.log("附着求职页:", url);
	return page;
}

/** @param {{ browser: any, page: any, workUrl?: string }} session */
async function ensurePage(session) {
	try {
		if (session.page && isUsableZhipinPage(session.page)) {
			return session.page;
		}
	} catch {
		/* dead */
	}
	const fresh = await resolveZhipinPage(session.browser);
	if (!fresh) {
		throw new Error("求职页丢失。请保持 /web/geek/jobs 标签开着，不要切到 SEO 页。");
	}
	session.page = fresh;
	return session.page;
}

/** @param {{ browser: any, page: any }} session */
async function softRecover(session, reason = "") {
	if (reason) console.log(`  软恢复（只重绑已有求职页）: ${reason}`);
	await sleep(2500);
	const existing = await resolveZhipinPage(session.browser);
	if (!existing) {
		throw new Error("软恢复失败：找不到 /web/geek/jobs。请手动保持该标签打开。");
	}
	session.page = existing;
	console.log(`  复用: ${session.page.url()}`);
}

/** @param {{ browser: any, page: any }} session */
async function evaluateWithRetry(session, fn, ...args) {
	let lastError;
	for (let i = 0; i < 4; i++) {
		try {
			await ensurePage(session);
			return await session.page.evaluate(fn, ...args);
		} catch (error) {
			lastError = error;
			const msg = String(error.message || error);
			if (
				!/Execution context was destroyed|Target closed|detached Frame|Session closed|Failed to fetch/i.test(
					msg,
				)
			) {
				throw error;
			}
			console.warn(`  页面上下文短暂失效，等待后重试 ${i + 1}/4 ...`);
			await softRecover(session, "evaluate 重试");
		}
	}
	throw lastError;
}

/** @param {{ browser: any, page: any }} session */
async function apiGet(session, apiPath, params, context = "api") {
	const maxAttempts = 4;
	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		const payload = await evaluateWithRetry(
			session,
			async (apiPath, params) => {
				const qs = new URLSearchParams(params);
				try {
					const res = await fetch(`${apiPath}?${qs}`, {
						credentials: "include",
						headers: { "X-Requested-With": "XMLHttpRequest" },
					});
					const text = await res.text();
					let json;
					try {
						json = JSON.parse(text);
					} catch {
						return {
							code: -1,
							message: "non-json",
							httpStatus: res.status,
							text: text.slice(0, 200),
						};
					}
					return { ...json, httpStatus: res.status };
				} catch (error) {
					return {
						code: -2,
						message: String(error?.message || error),
						httpStatus: 0,
					};
				}
			},
			apiPath,
			params,
		);

		if (payload?.code === 0) return payload;
		if (payload?.code === -2) {
			console.warn(`  fetch 失败: ${payload.message}，软恢复后重试`);
			await softRecover(session, "fetch 失败");
			await sleepRandom(2, 4, "fetch 冷却");
			continue;
		}

		const resumed = await handleRisk(session, payload, `${context}#${attempt}`);
		if (!resumed) {
			throw new Error(`接口失败: code=${payload?.code} message=${payload?.message}`);
		}
		if (attempt === maxAttempts) {
			throw new Error(`多次重试仍失败: code=${payload?.code} message=${payload?.message}`);
		}
		await sleepRandom(3, 6, "风控后冷却");
	}
	throw new Error("apiGet unreachable");
}

/** @param {{ browser: any, page: any }} session */
async function handleRisk(session, payload, context) {
	const code = payload?.code;
	const message = payload?.message || "";
	if (code === 0) return false;

	console.error(`\n⚠ 风控/异常 [${context}] code=${code} message=${message}`);

	if (code === 37) {
		await softRecover(session, "code=37 环境异常");
		return true;
	}

	if (RISK_CODES.has(code) || /异常|验证|频繁|限制/.test(message)) {
		console.error("请在已打开的 Chrome 窗口完成验证/解封，不要关闭脚本。");
		const answer = await ask("完成后按回车继续（输入 abort 终止）: ");
		if (answer.toLowerCase() === "abort") {
			throw new Error("用户中止");
		}
		await softRecover(session, "用户完成验证后");
		return true;
	}

	throw new Error(`接口失败: code=${code} message=${message}`);
}

function processJob(job, detail, category, query, cityInfo) {
	const card = detail || {};
	return {
		category,
		cityScope: cityInfo.slug,
		cityScopeLabel: cityInfo.label,
		cityCode: cityInfo.code,
		query,
		jobName: job.jobName,
		salaryDesc: job.salaryDesc,
		skills: job.skills || [],
		jobExperience: job.jobExperience,
		jobDegree: job.jobDegree,
		cityName: job.cityName,
		areaDistrict: job.areaDistrict,
		businessDistrict: job.businessDistrict,
		brandName: job.brandName,
		brandStageName: job.brandStageName,
		brandIndustry: job.brandIndustry,
		brandScaleName: job.brandScaleName,
		welfareList: job.welfareList || [],
		jobLabels: card.jobLabels || job.jobLabels || [],
		postDescription: card.postDescription || "",
		address: card.address || "",
		encryptJobId: job.encryptJobId || job.jobId || "",
		securityId: job.securityId || "",
		lid: job.lid || "",
		scrapedAt: new Date().toISOString(),
	};
}

function jobKey(job) {
	return (
		job.encryptJobId ||
		job.securityId ||
		`${job.brandName}|${job.jobName}|${job.salaryDesc}`
	);
}

function loadExisting(filePath) {
	if (!fs.existsSync(filePath)) return [];
	try {
		const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
		return Array.isArray(data) ? data : [];
	} catch {
		return [];
	}
}

function saveJobs(filePath, jobs) {
	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, `${JSON.stringify(jobs, null, 2)}\n`, "utf8");
}

/** @param {{ browser: any, page: any }} session */
async function checkLogin(session) {
	await ensurePage(session);
	// 不用 page.cookies()：部分标签会 Session closed，把页弄挂
	const info = await evaluateWithRetry(session, () => {
		const text = document.body?.innerText || "";
		const cookieKeys = document.cookie
			.split(";")
			.map((s) => s.trim().split("=")[0])
			.filter(Boolean);
		return {
			url: location.href,
			title: document.title,
			snippet: text.replace(/\s+/g, " ").slice(0, 120),
			hasGeekNav: /消息|简历|职位/.test(text),
			domCookieKeys: cookieKeys,
			onGeek: location.href.includes("/web/geek"),
			onSeo: /seoRefer=/.test(location.href),
		};
	});
	if (info.onSeo || !info.onGeek) {
		throw new Error(`当前不是求职页（${info.url}）。请打开 /web/geek/jobs 后再跑。`);
	}
	const keys = info.domCookieKeys || [];
	const loggedInHint =
		keys.includes("__zp_stoken__") ||
		keys.includes("wt2") ||
		keys.includes("bst") ||
		info.hasGeekNav;
	return { ...info, cookieKeys: keys, loggedInHint };
}

/** @param {{ browser: any, page: any, workUrl?: string }} session */
async function scrapeCategory(session, categoryKey, args) {
	const meta = CATEGORIES[categoryKey];
	const outFile = outputPath(categoryKey, args.citySlug);
	const jobs = loadExisting(outFile);
	const seen = new Set(jobs.map(jobKey));
	let fetched = 0;
	let detailCount = 0;
	const already = jobs.length;

	console.log(
		`\n===== 开始抓取：${meta.label} / ${args.cityInfo.label}（目标 ${args.maxJobs}，已有 ${already}）=====`,
	);

	for (const query of meta.queries) {
		if (jobs.length >= args.maxJobs) break;
		console.log(`\n关键词: ${query}`);

		for (let pageNo = 1; pageNo <= args.pages; pageNo++) {
			if (jobs.length >= args.maxJobs) break;

			const listPayload = await apiGet(
				session,
				"/wapi/zpgeek/search/joblist.json",
				{
					scene: "1",
					query,
					city: args.cityCode,
					page: String(pageNo),
					pageSize: String(args.pageSize),
				},
				`joblist ${query} p${pageNo}`,
			);

			const list = listPayload?.zpData?.jobList || [];
			const hasMore = Boolean(listPayload?.zpData?.hasMore);
			console.log(`  第 ${pageNo} 页: ${list.length} 条 (code=${listPayload.code})`);
			if (!list.length) break;

			for (const job of list) {
				if (jobs.length >= args.maxJobs) break;
				const key = jobKey(job);
				if (seen.has(key)) {
					console.log(`  · 跳过重复: ${job.jobName}`);
					continue;
				}

				let detail = null;
				if (args.detail) {
					await sleepRandom(args.delayDetailMin, args.delayDetailMax, "详情限速");
					const cardPayload = await apiGet(
						session,
						"/wapi/zpgeek/job/card.json",
						{
							securityId: job.securityId,
							lid: job.lid || "",
							sessionId: "",
						},
						`card ${job.jobName}`,
					);
					detail = cardPayload?.zpData?.jobCard || null;
					detailCount += 1;
					if (detailCount % args.batchSize === 0) {
						await sleepRandom(args.batchRestMin, args.batchRestMax, "批次休息");
					}
				}

				const row = processJob(job, detail, categoryKey, query, args.cityInfo);
				jobs.push(row);
				seen.add(key);
				fetched += 1;
				saveJobs(outFile, jobs);
				console.log(
					`  ✓ [${jobs.length}/${args.maxJobs}] ${row.jobName} | ${row.salaryDesc} | ${row.brandName}`,
				);
			}

			if (!hasMore) break;
			await sleepRandom(args.delayPageMin, args.delayPageMax, "翻页限速");
		}
	}

	console.log(`\n${meta.label}/${args.cityInfo.label} 完成：累计 ${jobs.length} 条 → ${outFile}`);
	return { outFile, total: jobs.length, fetched };
}

async function main() {
	const args = parseArgs(process.argv.slice(2));
	if (args.help) {
		console.log(`Usage:
  node zhipin-cdp-scraper.mjs --category aigc --city shanghai --max-jobs 100
  node zhipin-cdp-scraper.mjs --category aigc --city nationwide --max-jobs 100

Options:
  --category frontend|aigc|all
  --city shanghai|nationwide|<城市码>   上海与全国分文件保存
  --pages N          每个关键词最多页数（默认 10，平台约上限 10）
  --page-size N      每页条数（默认 15）
  --max-jobs N       目标条数（文件累计达到即停，默认 100）
  --no-detail        只抓列表，不拉 JD 详情
`);
		return;
	}

	if (!CATEGORIES[args.category] && args.category !== "all") {
		throw new Error(`category 必须是 frontend / aigc / all，收到: ${args.category}`);
	}

	console.log(`范围: ${args.cityInfo.label} (${args.cityCode}) → *- ${args.citySlug}-jobs.json`);

	const browser = await connectBrowser();
	const session = { browser, page: null, workUrl: args.workUrl };
	try {
		session.page = await getZhipinPage(browser, args.workUrl);
		const login = await checkLogin(session);
		console.log("页面:", login.url);
		console.log("登录迹象:", login.loggedInHint ? "是" : "不确定");
		console.log(
			"Cookie 关键字段:",
			login.cookieKeys.filter((k) => k.includes("zp") || k === "wt2" || k === "__a").join(", ") ||
				"(无)",
		);

		if (!login.loggedInHint) {
			console.error("看起来未登录。请在 CDP Chrome 窗口登录 BOSS 后重试。");
			process.exit(2);
		}

		if (args.check) {
			const probe = await apiGet(
				session,
				"/wapi/zpgeek/search/joblist.json",
				{
					scene: "1",
					query: "AIGC",
					city: args.cityCode,
					page: "1",
					pageSize: "2",
				},
				"check",
			);
			console.log("探测 code:", probe.code, probe.message);
			const sample = (probe.zpData?.jobList || []).map((j) => ({
				jobName: j.jobName,
				salaryDesc: j.salaryDesc,
				brandName: j.brandName,
				cityName: j.cityName,
			}));
			console.log("样本:", JSON.stringify(sample, null, 2));
			if (probe.code !== 0) process.exit(3);
			console.log("✓ CDP + 登录态 + joblist 通路正常");
			return;
		}

		console.log("开始抓取（不刷新 SEO 页）...");

		const keys = args.category === "all" ? Object.keys(CATEGORIES) : [args.category];
		const results = [];
		for (const key of keys) {
			results.push(await scrapeCategory(session, key, args));
		}

		console.log("\n全部完成:");
		for (const r of results) {
			console.log(`  - ${r.outFile} (${r.total} 条, 本轮新增 ${r.fetched})`);
		}
	} finally {
		await browser.disconnect();
	}
}

main().catch((error) => {
	console.error("失败:", error.message || error);
	process.exit(1);
});

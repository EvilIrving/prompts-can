# Handoff — `ai-digest`(CDP 版每日 AI/Tech 早报 skill)

> 拿到这个文件夹后,看这一篇就能接着做。它说明:已经实现了什么、整体架构和设计思想、怎么跑、文件结构,以及还能往哪里扩。

---

## 1. 这个项目是什么

为一名紧跟 AI 行业的开发者,每天早上自动生成一份**数据来源丰富、可读性强的早报文章**(不是清单)。

技术底座是 **CDP(Chrome DevTools Protocol)**:连接一台已登录的真实 Chrome(`:9222`),用它去抓 JS 渲染、需要登录、有反爬的页面(X、V2EX、Reddit、官方 blog),纯数据 API(HN、RSS、Hugging Face、arXiv、GitHub)则直连 HTTP。抓回来的素材汇总成一个结构化「素材包」,再由跑这个 skill 的 Claude 读素材、融会贯通写成文章。

一句话:**脚本负责「读大量信息」,Claude 负责「写成一篇文章」。**

---

## 2. 设计思想(为什么这么做)

**CDP 接管真实浏览器,而不是纯 fetch 或每次新开无头浏览器。** 纯 `fetch` 抓不动 Cloudflare、登录墙、JS 渲染页;每次新开浏览器又没有登录态。复用一台你平时登录的 Chrome,既过墙又带 session,而且适合定时无人值守。

**脚本不写稿、不调用任何 AI。** 它只产出素材包(`out/digest-<date>.md` + `.json`)。成文交给跑 skill 的 Claude(本机会话或定时任务那次运行)。好处是写作质量、风格、语言都能随时调,不被脚本里写死的模板限制;也不需要在脚本里塞 API key。若以后想完全无人值守直出成品,可另加一个 `write.js` 直连 Claude API(目前不走这条路)。

**来源是论据,不是栏目。** 输出要求是一篇有标题、有叙事、有观点的文章,把各来源的内容自然编织进行文,链接内联,而不是按「## HN / ## Reddit」分区堆条目。

**诚实优先,绝不编造。** 抓不到的来源(掉登录、限流)在素材顶部记为 gap,行文里一句带过;X 引用尤其不许杜撰。

**热门 ≠ 新发布。** GitHub trending、Product Hunt、HF、HN 首页、Reddit top 是「现在热」的榜,条目不一定是今天创建的。这些标 `trending`,不按创建时间过滤,排序时看热度而非时效。

**单源失败不拖垮整体。** 每个 collector 独立 `settle`,一个崩了不影响其余。

**人不在场就不阻塞。** 遇到人机验证:交互式运行会暂停等你处理;无人值守运行直接记 gap 跳过。

---

## 3. 已实现的功能(当前状态)

**抓取来源(10 个 collector,均可在 `sources.json` 单独开关)**

- `hn` — Hacker News,Algolia 首页热门 + 关键词按日期范围搜索(纯 HTTP)。首页条目标 trending。
- `rss` — ~28 个官方 blog/release 源(OpenAI、DeepMind、GitHub、NVIDIA、HF、agent 工具等),纯 fetch,失败时自动改用浏览器内 fetch。按时间窗截断。
- `producthunt` — 今日 AI 榜 + Today 榜(CDP 读 RSS 过墙),标 trending。
- `huggingface` — 按 likes/downloads/最近修改的热门模型(纯 HTTP API),标 trending。
- `arxiv` — cs.AI/CL/LG/CV 等最近论文(Atom API,纯 HTTP),按时间窗截断。
- `github` — 关注 repo 的最新 release(按时间窗,有 72h 下限)+ 话题 trending 搜索(标 trending,回溯≥14 天)。
- `web` — 无好用 RSS 的 JS 渲染页(Anthropic news、Mistral、Cursor changelog、benchmark 站),CDP 渲染后采标题链接 + 页面快照。
- `x` — 已登录浏览器读 X lists / following 时间线(CDP),按时间窗过滤;读不到记 gap,不杜撰。
- `v2ex` — 热门 API(CDP 过墙),过滤推广节点。
- `reddit` — 各 subreddit 的 top(CDP 读 `.json` 过墙),`top` 窗口随报告时长自动切 day/week/month,标 trending。

**编排与产出(`collect.js`)**
去重(含 utm 清洗)→ 按「时效 + 热度 + 来源权重」打分排序(trending 项时效中性化)→ 可选正文增强 → 写 `out/digest-<date>.json`(结构化)和 `out/digest-<date>.md`(按来源分组、顶部列 gap 的可读素材)。

**正文增强(`lib/enrich.js`,默认开,top 12)**
对排名最高的官方/研究/工具/发布/PH 类外链,点进原文用 Readability-lite 提正文,写进素材的「Full text」段。HN/Reddit/X/V2EX 跳过(本身带讨论文本)。`--enrich N` 调数量,`0` 关闭。

**人机验证闸门(`lib/cdp.js`)**
`detectChallenge` 识别 Cloudflare 验证/验证码/登录墙;命中后 `waitForHuman` 暂停并保留页面,终端提示去 Chrome 处理,通过后自动继续或按 Enter 继续。无人值守(无 TTY 或 `AI_DIGEST_NONINTERACTIVE=1`)不阻塞、记 gap。脚本只读 DOM 文本,**不截图、不做视觉识别**。

**时间窗 / 周报月报**
单一开关 `output.recencyHours`(默认 36h),命令行 `--days N` / `--hours N` 覆盖,统一驱动所有来源的过滤 + Reddit/HN 的 day/week/month 选择。出周报 = `node collect.js --days 7`。

**写作规范** 沉淀在 `SKILL.md`:一篇文章而非清单、链接内联、来源即论据、诚实标注 gap。

**已验证**:全部脚本 `node --check` 通过、`sources.json` 合法;RSS/Atom 解析、去重、关键词、时间窗、trending 排序、Reddit 窗口映射、PH 解析均用合成数据跑通。本沙箱无外网,真实抓取要在你本机跑。

**尚未做 / 已知限制**
- 脚本不自动写文章(按设计交给 Claude)。
- 沙箱环境连不到本机 `:9222`,CDP 部分必须在本机 Claude Code 跑。
- Product Hunt 走 RSS,拿不到精确票数(要票数需 PH GraphQL token)。
- `web` collector 只采标题链接 + 快照;深度正文靠 enrichment 那一层补。
- X 抓取受登录态/限流影响,属 best-effort。

---

## 4. 怎么跑(端到端)

```bash
# 0) 安装依赖(首次)
cd ai-digest && npm install            # puppeteer-core + fast-xml-parser

# 1) 起带登录态的本机 Chrome(:9222)。首次在弹出的窗口里登录 X 等
node chrome-launch.js

# 2) 抓取 + 汇总(产出 out/digest-<date>.md + .json)
node collect.js                        # 默认窗口
node collect.js --days 7               # 上周报告
node collect.js --enrich 20            # 多读 20 条原文正文

# 3) 写文章:让 Claude 读 out/digest-<date>.md,按 SKILL.md 规范成文,直接发给你

# 4)(自动化)用 schedule skill 设成每天早 7 点跑 1→2→3
```

可选环境变量:`GITHUB_TOKEN`(抬高 GitHub 限额)、`CDP_URL`(默认 `http://127.0.0.1:9222`)、`CDP_PROFILE`(Chrome 用户目录)、`AI_DIGEST_VERIFY_TIMEOUT`(验证等待秒数,默认 180)、`AI_DIGEST_NONINTERACTIVE=1`(强制无人值守)。

**运行环境要求**:必须在「bash 即本机」的环境(本机 Claude Code),因为要连本机 Chrome。Cowork 隔离沙箱跑不了 CDP 部分。

**安装为 skill**:把整个 `ai-digest/` 拷到 `~/.claude/skills/ai-digest`,`npm install` 一次,之后说「跑 ai-digest」或定时触发即可。

---

## 5. 文件结构

```
ai-digest/
  SKILL.md            skill 定义:触发时机、CDP 前置、运行步骤、写作规范、时间窗、enrichment、验证闸门
  HANDOFF.md          本文件
  package.json        依赖:puppeteer-core, fast-xml-parser
  sources.json        全部来源配置 + output 参数(可维护,加源不用改代码)
  chrome-launch.js    起带 :9222 调试端口 + 独立 profile(复用登录态)的本机 Chrome
  collect.js          编排:跑各 collector → 去重 → 排序 → (可选)正文增强 → 写素材包
  lib/
    cdp.js            CDP 连接;导航/取文/滚动/正文提取/浏览器内 fetch;detectChallenge + waitForHuman 验证闸门
    util.js           fetch 重试、时间窗、关键词匹配、去重、Reddit top 窗口映射
    enrich.js         点进 top-N 链接读正文(Readability-lite)
  collectors/         每个文件 = 一个来源,统一导出 collect(cfg, globalCfg) → items[]
    hn.js  rss.js  producthunt.js  huggingface.js  arxiv.js
    github.js  web.js  x.js  v2ex.js  reddit.js
  out/                每日产物:digest-<date>.json(结构化) + digest-<date>.md(写稿素材)
```

**数据流**:`sources.json` → `collect.js` 调各 `collectors/*`(纯 HTTP 直连 / CDP 经 `lib/cdp.js` 过墙带登录) → 合并去重排序 → `lib/enrich.js` 补正文 → `out/digest-<date>.{json,md}` → Claude 读 md 写文章。

**条目统一结构**(各 collector 产出):`{ source, type, title, url, summary, points?, comments?, downloads?, author?, publishedMs?, trending?, gap?, fullText? }`。

---

## 6. 扩展指南

- **加一个 RSS / 官方源**:往 `sources.json` 的 `rss.feeds[]`(有 RSS)或 `web.pages[]`(JS 渲染页)加一个对象即可,无需改代码。
- **加一个全新类型来源**:在 `collectors/` 下新建文件,导出 `async collect(cfg, globalCfg)` 返回条目数组;在 `collect.js` 的 `COLLECTORS` 数组注册;在 `renderMd` 的 `order` / `titles` 里加分组标题;在 `sources.json` 加配置块。纯 API 用 `lib/util.js` 的 fetch;需要浏览器/过墙/登录用 `lib/cdp.js`。
- **调写作风格 / 改成英文 / 出 5 段速读版**:改 `SKILL.md` 第「写作规范」节,或直接在写稿那一步给 Claude 指令。
- **完全无人值守直出文章**:新增 `write.js`,读 `out/digest-<date>.md`,直连 Claude API(`ANTHROPIC_API_KEY`)产出成品,再接 schedule。

---

## 7. 接着做的恢复 Prompt

> 接着 `ai-digest/HANDOFF.md` 做。先 `npm install`,再 `node chrome-launch.js` 起带登录态的本机 Chrome(首次登录 X)。然后 `node collect.js`(或 `--days 7` 出周报、`--enrich 20` 多读正文),它会产出 `out/digest-<date>.md`。最后请你读这份素材,按 `SKILL.md` 的写作规范**融会贯通写成一篇可读性强的文章**(是文章不是清单、链接内联、gap 如实带过),直接发给我。跑顺后把整个流程用 schedule 设成每天早 7 点自动执行。

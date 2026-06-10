---
name: ai-digest
description: >-
  每日早间 AI/Tech digest。通过 CDP 接管一台已登录的本机 Chrome(:9222) 抓取大量来源
  (官方 blog/RSS、GitHub、Hugging Face、arXiv、Hacker News、V2EX、X lists),
  汇总成素材包,再由 Claude 融会贯通写成一篇可读性强的早报文章直接发到 app。
  当用户说「今天的 AI 早报 / morning digest / 跑一下 ai-digest」或到了每天早上的
  定时触发时使用。
---

# ai-digest

把当天 AI/开发圈最值得关心的事,从几十个来源里抓回来,**写成一篇连贯的文章**(不是清单),直接发给用户。技术底座是 **CDP**:连接一台已登录的真实 Chrome,既能过 Cloudflare / 反爬,又能读需要登录的 X、V2EX —— 这比纯 fetch 或每次现开浏览器更适合自动化。

## 运行环境(重要)

- 必须在 **bash 即本机** 的环境运行(本机的 Claude Code),因为要连本机 Chrome 的 `:9222`。Cowork 的隔离沙箱碰不到本机 Chrome,跑不了 CDP 部分。
- 纯 HTTP 来源(HN、RSS、Hugging Face、arXiv、GitHub)不依赖浏览器,任何环境都能跑;CDP 来源(X、V2EX、JS 渲染的官方页)需要 Chrome 在线。

## 依赖

```bash
cd <这个 skill 目录>
npm install        # puppeteer-core + fast-xml-parser
```

可选环境变量:`GITHUB_TOKEN`(抬高 GitHub API 限额)、`CDP_URL`(默认 http://127.0.0.1:9222)、`CDP_PROFILE`(Chrome 用户目录,默认 ~/.ai-digest-chrome)。

## 每次运行步骤

1. **起 Chrome(带登录态)**
   ```bash
   node chrome-launch.js
   ```
   首次会用独立 profile 打开一个 Chrome 窗口。**在这个窗口里登录一次 X**(以及任何需要登录的站),之后 profile 会复用登录态。已经在线则自动 no-op。
   - 自动化场景:确保该 profile 里 X 仍登录;掉登录时 X 来源会如实标记为 gap,不编造。

2. **抓取 + 汇总**
   ```bash
   node collect.js                 # 读 ./sources.json,默认窗口看 output.recencyHours
   node collect.js --days 7        # 上周报告(整周)
   node collect.js --hours 48      # 近 48 小时
   node collect.js --enrich 20     # 多点进 20 条原文读正文(覆盖配置默认)
   ```
   产出两份文件到 `out/`:
   - `digest-<date>.json` —— 结构化素材(去重、按相关性排序)
   - `digest-<date>.md` —— 给写稿用的可读素材,按来源分组,顶部列出抓取缺口(gaps)

3. **写文章(Claude 来做,不是脚本)**
   读 `out/digest-<date>.md`,把素材融会贯通写成**一篇文章**。然后把文章直接发给用户(app 消息)。

4. **(自动化)调度**
   用 schedule skill 设成每天早上(如 7:00)自动执行上面 1→2→3,并把成稿发到 app。

## 写作规范(产出是文章,不是清单)

- **一篇文章的结构**:抓人的标题 + 一段开场点题;正文用自然段把当天最重要的几条线索串起来(共同主题、对比、因果);结尾给 AI 开发者一个判断或启示。
- **不要**用「## Hacker News / ## V2EX」这种按来源切分的小标题堆条目。来源是论据,自然编织进行文。
- **链接内联**:把可点击链接嵌进正文相关词句(Markdown 内联链接),points/评论数只在能增强说服力时顺带提。
- 语气像懂行的编辑跟开发者聊今天最该关心的事;紧凑、有节奏、可速读但有深度。
- **诚实**:`md` 顶部的 gaps 要在行文里一句带过,**绝不编造**(尤其 X 引用)。不为凑长度灌水,也不怕长文。
- 标题可用 `☕ AI/Tech Morning Digest — <今天日期>`。

## 时间窗 / 出周报或月报

只有一个总开关:`output.recencyHours`(默认 36 小时),命令行可临时覆盖 `--days N` 或 `--hours N`。这个数字会同时驱动**每个**来源的时间过滤,以及 Reddit / HN 的「top of day|week|month」选择,所以出周报就是 `node collect.js --days 7`,月报 `--days 30`。具体行为:RSS / arXiv / GitHub releases / X / V2EX / Reddit 都按这个窗口截断;Reddit `top` 自动切到对应的 day/week/month;HN 在「首页热门」之外再按日期范围搜过去整段时间;GitHub releases 有 72 小时下限(发布稀疏)。

## 热门 ≠ 今天创建(trending 语义)

GitHub trending、Product Hunt、Hugging Face、HN 首页、Reddit top 这些是「现在热」的榜,不代表条目是今天才创建/发布的(一个今天上热榜的 repo 可能是几年前建的)。这些条目会被标 `trending`:**不按创建时间过滤**,排序时把「时效」分中性化、改看热度(stars / 点赞 / 下载)。素材里它们显示成 `🔥 trending`(GitHub 会附 `created <日期>`),而不是一个会误导的「发布时间」。

## 是否点进原文读正文(enrichment)

默认**会**点进排名最高的若干条链接读正文(不是只拿标题列表)。由 `output.enrichTopN`(默认 12)控制条数,只对官方 blog / 研究 / agent 工具 / 发布 / benchmark / PH 这类带正文的外链做,跳过 HN/Reddit/X/V2EX(它们本身已带讨论文本)。读到的正文写进素材的「Full text」段,标 `full text ✓`。设 `--enrich 0` 关闭。注意:开了会更慢,也可能多触发几次人机验证暂停。

## 配置 sources.json

逐来源开关与参数都在 `sources.json`:`keywords`(相关性过滤)、`hn`、`rss.feeds[]`、`producthunt.feeds[]`、`huggingface.modelUrls[]`、`arxiv`、`github.releaseRepos[]/searchQueries[]`、`web.pages[]`(JS 渲染页)、`reddit.subreddits[]`(sort=hot|top|new)、`x.lists[]`(GraphQL 拦截为主,DOM 回退)、`v2ex`、`output`(recencyHours / 各类上限 / 时区 / enrichTopN / pauseForVerification)。加源就往对应数组里加对象,无需改代码。

**写稿用什么 AI**:脚本不调用任何 AI、不产出文章,只输出素材包。成文由运行本 skill 的 Claude(本机会话或定时任务那次运行)读 `out/digest-<date>.md` 直接写,无独立模型调用、无需 API key。若要脚本完全自动直出成品(脚本内直连 Claude API),需另设 `ANTHROPIC_API_KEY` 并加一个写稿脚本——默认不走这条路。

## 人机验证 / 登录(交互式暂停)

X 优先走 GraphQL 拦截（CDP Network 层截获 timeline GraphQL 响应，拿结构化 tweet JSON；DOM 为空时回退）。此外，抓 X、V2EX、Reddit、JS 渲染官方页时,若页面弹出 Cloudflare 验证、验证码或登录墙,脚本会**暂停并保留该页面**,在终端提示你去 Chrome 窗口里完成验证,然后回终端按 Enter 继续(验证通过后也会自动继续)。这样就不会像以前那样「等几秒就抓走、直接切下一页」。

- 仅在**交互式运行**(终端有 TTY)时暂停;**定时/无人值守**运行不会卡住,会把该来源记为 gap 继续。
- 开关:`sources.json` 的 `output.pauseForVerification`(默认 true)。等待上限用环境变量 `AI_DIGEST_VERIFY_TIMEOUT`(秒,默认 180)。强制无人值守:`AI_DIGEST_NONINTERACTIVE=1`。
- RSS 那批(~28 个源)不弹暂停,失败就静默回退,避免反复打断。
- 脚本只读 DOM 文本,**不截图、不做视觉识别**。

## 故障与回退

- `Cannot reach Chrome DevTools at :9222` → 先 `node chrome-launch.js`。
- 某 RSS 403/超时 → 脚本会自动改用浏览器内 fetch(CDP 在线时)。
- X 没抓到 → 多半是掉登录或限流;交互式会暂停让你登录,无人值守则记为 gap。
- 单个来源崩溃不会中断整体(每个 collector 独立 settle)。

## 文件结构

```
ai-digest/
  SKILL.md           本文件
  package.json
  sources.json       来源配置(可维护)
  chrome-launch.js   起带调试端口+登录态的本机 Chrome
  collect.js         编排:抓取→去重→排序→(可选)正文增强→出素材包
  lib/
    cdp.js           CDP 连接 + 导航/取文/滚动/正文提取/浏览器内 fetch + 验证闸门
    util.js          fetch 重试、时间窗、关键词、去重、Reddit top 窗口
    enrich.js        点进 top-N 链接读正文
  collectors/
    hn.js rss.js producthunt.js huggingface.js arxiv.js github.js web.js x.js v2ex.js reddit.js
  out/               每日产物(json + md)
```

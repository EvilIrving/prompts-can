---
name: browser-tools
description: 用于需要分析网页内容的深度网络调研。以下任一情况必须触发：用户要求调研、竞品分析、资料搜集、数据挖掘或多源事实核验；关键结论依赖网页原文或结构化数据；Web Search、网页读取、fetch 或 curl 只返回摘要、正文缺失或截断、来源质量不足；目标页依赖 JavaScript、登录态、登录墙或人机验证。触发后先用 Web Search 和普通抓取，结果满足相关性、权威性、完整性、时效性和可核验性时停止；仅在不满足时升级到 CDP。不要用于简单导航、单一公开页面已足够的查询、前端测试或通用浏览器自动化。登录和验证交给人工，禁止绕过付费墙。
metadata:
  trigger-intents: deep-web-research, competitor-research, source-verification, web-data-mining
  trigger-signals: multi-source evidence, incomplete content, dynamic DOM, authenticated content, login wall, human verification
  escalation-order: web-search, normal-page-read, fetch-or-curl, cdp
  do-not-trigger: simple navigation, sufficient single public source, frontend testing, generic browser automation
  hard-boundary: never bypass paywalls; pause for user login or human verification
---

# 分层网页调研（CDP 后备通道）

将 CDP 作为质量提升和访问能力补充，而不是所有调研任务的默认入口。

**产品定位**：当 Web Search / fetch 拿不全、但页面公开可访问时，附着本机已登录 Chrome，用真实 DOM 取正文。遇到人机验证或登录，暂停让用户点一下/扫码，再 `resume`。需要展开全文、翻页、关 cookie 条时，可用 **interactive 快照 + ref 点击**。不做付费墙绕过，不做全自动黑产式操作。

## 安装

在本目录（`skills/browser-tools`）执行：

```bash
npm install
chmod +x browser-*.js
```

macOS + Google Chrome。环境变量：

| 变量 | 含义 |
|------|------|
| `BROWSER_TOOLS_PORT` | 调试端口，默认 `9222` |
| `BROWSER_TOOLS_URL` | 完整 CDP URL |
| `BROWSER_TOOLS_CHROME` | Chrome 可执行文件 |
| `BROWSER_TOOLS_CHROME_DATA_DIR` | Profile 根目录 |
| `BROWSER_TOOLS_MAX_OUTPUT_CHARS` | 输出字符预算，默认 50000 |

缓存与会话：`~/.cache/browser-tools`（敏感，勿提交）。

## 标准调研流程

### 第一层：搜索与普通抓取

先 Web Search，再 `fetch`/内置读取。已足够则**不要**启动 CDP。

### 第二层：CDP 取文

```bash
./browser-start.js --profile
./browser-research.js open "https://example.com/article" --json
```

| 结果 | 退出码 | 动作 |
|------|--------|------|
| 正文就绪 | 0 | 使用 content |
| `PAUSED`（登录/人机） | 2 | 用户处理后 `./browser-research.js resume` |
| `BLOCKED` paywall | 3 | 停止，不绕过 |

### 第三层：为读而点（高价值）

正文被折叠、需翻页或关掉挡板时：

```bash
./browser-page.js interactive --json
# 从树中选 ref，例如 ref_12 = "Read more"
./browser-action.js click --ref ref_12 --json
./browser-action.js wait --ms 800 --json
./browser-research.js resume --json
# 或再读树
./browser-page.js interactive --json
```

其它观察模式：

```bash
./browser-page.js text --json
./browser-page.js article --json
./browser-action.js scroll-to --ref ref_3 --json
./browser-action.js hover --ref ref_5 --json
```

**约束**：自动点只用于露出公开内容。登录/验证码仍人协助。付费墙仍停。不要串很长的点击流水线；一点一读更稳。

## 目标标签

多标签时不要猜最后一个 tab：

```bash
./browser-tabs.js list --json
./browser-eval.js "document.title" --target <id> --json
```

支持 `--target` / `--url` / `--title`。多候选 → `target_ambiguous`。  
`browser-list.js` 是 `tabs list` 的别名。  
`research` / `page` / `action` 会优先复用 research session 的 target。

## 行为约束

- 不要因有 CDP 就跳过 Search/fetch
- 优先 `browser-research.js`（阻断识别 + resume）
- 验证墙不要自动绕过；付费墙不可恢复
- Cookie 默认脱敏（`--include-values` 仅本地调试）
- eval 默认 sanitize（`--unsafe-raw-output` 仅本地调试）
- pick 返回元素描述，不是可靠 CSS selector
- `browser-content.js` 仅兼容；新任务用 research / page

## 命令一览

| 命令 | 用途 |
|------|------|
| `browser-start.js` | 启动隔离 Chrome + 可选 profile |
| `browser-research.js` | **主路径**：打开/恢复/状态 + 取文 |
| `browser-page.js` | interactive / text / article 观察 |
| `browser-action.js` | click / scroll-to / hover / wait（ref） |
| `browser-tabs.js` | 列出 target id |
| `browser-nav.js` | 导航 |
| `browser-eval.js` | 页内 JS（脱敏） |
| `browser-screenshot.js` | 截图 |
| `browser-pick.js` | 用户点选元素 |
| `browser-cookies.js` | Cookie 元数据 |

多数命令支持 `--json`。

## 分享

```bash
npm run package:skill -- ~/Desktop/browser-tools-skill.zip
```

## 设计说明

见 `HANDOFF.md`。吸收 Claude in Chrome 的 target、快照+ref、输出预算与脱敏；不复刻 sidepanel、内置 find 模型、GIF、权限 UI。  
**Source of truth：本目录 `skills/browser-tools`。**

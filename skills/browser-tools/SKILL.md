---
name: browser-tools
description: 用于需要分析网页内容的深度网络调研。以下任一情况必须触发：用户要求调研、竞品分析、资料搜集、数据挖掘或多源事实核验；关键结论依赖网页原文或结构化数据；Web Search、网页读取、fetch 或 curl 只返回摘要、正文缺失或截断、来源质量不足；目标页依赖 JavaScript、登录态、登录墙或人机验证。触发后先用 Web Search 和普通抓取，结果满足相关性、权威性、完整性、时效性和可核验性时停止；仅在不满足时升级到 CDP。不要用于简单导航、单一公开页面已足够的查询、前端测试或通用浏览器自动化。登录和验证交给人工，禁止绕过付费墙。
metadata:
  trigger-intents: deep-web-research, competitor-research, source-verification, web-data-mining
  trigger-signals: multi-source evidence, incomplete content, dynamic DOM, authenticated content, login wall, human verification
  escalation-order: web-search, fetch-plus-readability, jina-reader, cdp
  do-not-trigger: simple navigation, sufficient single public source, frontend testing, generic browser automation
  hard-boundary: never bypass paywalls; pause for user login or human verification
---

# 分层网页调研

将 CDP 作为质量提升和访问能力补充，而不是所有调研任务的默认入口。普通开放网页优先使用成本更低、速度更快的搜索和文本抓取；只有这些方式无法取得足够可靠的信息时，才使用可见 Chrome 的真实 DOM。

## 安装

在 Skill 目录执行：

```bash
npm install
chmod +x browser-*.js
```

当前启动脚本面向 macOS 和 Google Chrome。可通过 `BROWSER_TOOLS_CHROME` 指定 Chrome 可执行文件，通过 `BROWSER_TOOLS_CHROME_DATA_DIR` 指定 Profile 根目录，通过 `BROWSER_TOOLS_PORT` 修改默认端口 `9222`。

## 标准调研流程

### 第一层：搜索与普通抓取

先使用当前系统或代理可用的 Web Search 搜索相关来源，再使用内置网页读取工具，或用 `fetch` 获取开放网页的原始 HTML 并交给 Readability 提取正文。`fetch + Readability` 不执行页面 JavaScript：前者负责请求服务器返回的 HTML，后者只负责从这份 HTML 中清理导航、广告和侧栏并提取正文。

直接抓取为空、正文缺失或结构难以解析时，可将目标 URL 拼接到 `https://r.jina.ai/http://目标地址` 或 `https://r.jina.ai/https://目标地址`，使用 Jina Reader 获取 Markdown。匿名访问不要求 API Key，当前限额按每分钟 20 次管理；记录本轮调用次数并避免并发突发，收到 `429` 或限流响应时读取 `Retry-After`，若不存在则等待 60 秒后重试，最多重试一次。不要向 Jina Reader 发送公司内网地址、带密钥或令牌的 URL、认证请求头、Cookie、个人数据或其他敏感内容。

评估结果是否满足任务所需的相关性、来源权威性、正文完整性、时效性和关键内容可核验性。若普通方式已经取得完整正文、关键数据和足够来源，不要启动 Chrome 或 CDP。

### 第二层：CDP 质量提升

搜索结果仅有摘要，且 `fetch + Readability` 与允许使用的 Jina Reader 仍无法取得足够正文，或关键数据由 JavaScript 渲染、内容需要现有登录态、来源质量仍不足时，升级到 CDP。CDP 会先由 Chrome 加载页面并执行 JavaScript，再把渲染后的真实 DOM 交给 Readability；它与 `fetch + Readability` 使用相同的正文提取思路，但输入分别是原始 HTML 和浏览器渲染后的 DOM。先启动隔离浏览器并复制最近使用的 Profile：

```bash
./browser-start.js --profile
```

需要指定 Profile 时执行：

```bash
./browser-start.js --profile="Profile 1"
```

打开目标页面并提取真实 DOM：

```bash
./browser-research.js open "https://example.com/article"
```

脚本返回 `STATUS: PAUSED` 和退出码 `2` 时，立即停止自动化，让用户在当前 Chrome 窗口完成登录、验证码或人机验证。用户确认完成后，从同一标签页继续，不重新访问初始 URL：

```bash
./browser-research.js resume
```

脚本返回 `STATUS: BLOCKED`、`REASON: paywall` 和退出码 `3` 时停止，不点击订阅、不修改 DOM、不尝试隐藏遮罩或调用未授权接口。

只检查当前会话状态时执行：

```bash
./browser-research.js status
```

需要机器可读结果时给任一命令添加 `--json`。

## 行为约束

不要因为本 Skill 提供 CDP 能力就跳过 Web Search、`fetch + Readability` 和适用时的 Jina Reader。把 CDP 用于补齐缺失内容、验证关键细节或读取必须在真实浏览器环境中呈现的页面，不要重复抓取已经足够完整的开放内容。

升级到 CDP 后优先使用 `browser-research.js`；它会保存目标标签页并支持人工处理后恢复。不要将 Cookie、Local Storage、Profile 副本或会话状态加入分享包和版本控制。

检测到验证墙后不要自动点击、填写或轮询绕过；明确告诉用户需要在可见浏览器中处理。恢复时读取当前页面状态，若仍被阻断则继续保持暂停。

付费墙是不可恢复阻断。登录后仍显示订阅要求时，按付费墙处理。

无论使用哪一层，均保留来源 URL；涉及关键结论时交叉核验多个来源，并区分搜索摘要、普通抓取正文和浏览器真实 DOM 三种证据，不将登录状态等同于内容授权。

## 底层工具

需要检查页面结构时使用 `browser-eval.js`，需要导航或新标签页时使用 `browser-nav.js`，需要用户选择 DOM 元素时使用 `browser-pick.js`，需要截图验证视觉状态时使用 `browser-screenshot.js`。不要在调研输出中打印 `browser-cookies.js` 的结果。

旧版 `browser-content.js <url>` 仅保留兼容性，不具备阻断识别和恢复语义；新任务不要使用它。

## 分享

生成白名单分享包，避免混入 `node_modules`、站点专用脚本或本机数据：

```bash
npm run package:skill -- ~/Desktop/browser-tools-skill.zip
```

接收方将压缩包内的 `browser-tools` 放入 `~/.claude/skills/` 后执行安装命令即可；Profile 副本和会话文件只会写入接收方本机的 `~/.cache/browser-tools`。

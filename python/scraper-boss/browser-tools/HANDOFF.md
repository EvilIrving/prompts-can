# Handoff — 基于 Claude in Chrome 研究优化 `browser-tools`

> 这是一份可直接交给 Grok 或其他 coding agent 的项目交接文档。
>
> 目标不是复刻 Claude in Chrome，也不是复制其压缩代码，而是理解它解决浏览器 Agent 可靠性问题的方法，再按 `browser-tools` 的真实用途进行选择性重构。
>
> 本文记录了本轮对本地 Claude in Chrome 1.0.77 patched 扩展、相关工具契约、当前 `browser-tools` 和 BOSS 直聘专用抓取器的完整研究成果。接手者应先读完本文，再开始修改。

---

## 1. 一句话结论

`browser-tools` 不应被改造成缩小版 Claude in Chrome。

正确方向是继续保持：

```text
轻量 CDP CLI 工具箱
+ 可见、已登录的本地 Chrome
+ 站点专用 scraper / adapter
+ 外部 coding agent 负责组合调用
```

应该从 Claude in Chrome 吸收的是控制面能力：

- 明确、稳定地选择目标标签页；
- 为页面生成低噪声、有限大小的交互快照；
- 使用可失效的元素引用而不是让模型反复拼 selector；
- 对工具输出进行大小限制和敏感信息脱敏；
- 将读、调试、输入、点击等动作区分开；
- 在导航、SPA 重建、execution context 销毁和 CDP detach 后给出可恢复错误；
- 每次工具执行后返回更新后的目标页面上下文。

不应该照抄的是 Claude 的 sidepanel、模型调用、权限 UI、tab group、GIF、虚拟光标、定时任务、自然语言 `find` 小模型调用和完整通用浏览器 Agent 状态机。

对于 BOSS 直聘这类抓取任务，优先级仍然应是：

```text
页面登录态 API > 结构化 DOM > Readability/正文抽取 > 通用交互树 > 截图/坐标操作
```

---

## 2. 项目当前真实定位

### 2.1 `browser-tools` 不是普通 npm 库

目标目录：

```text
python/scraper-boss/browser-tools/
```

它没有单一 package 入口，而是一组由 `SKILL.md` 编排的独立 CLI：

```text
browser-start.js
browser-nav.js
browser-eval.js
browser-content.js
browser-pick.js
browser-cookies.js
browser-screenshot.js
browser-hn-scraper.js
SKILL.md
package.json
```

其声明用途见 `SKILL.md:1-8`：通过 Chrome DevTools Protocol 连接 `:9222`，让外部 Agent 辅助浏览器自动化、前端测试和动态页面提取。

### 2.2 它实际服务两个层次

第一层是通用、短生命周期的工具：

- 启动 Chrome；
- 导航；
- 执行任意页面 JavaScript；
- 截图；
- 用户手动选择元素；
- 查看 Cookie；
- 抽取文章正文。

第二层是站点专用抓取器，例如：

```text
python/scraper-boss/zhipin-cdp-scraper.mjs
```

该脚本不靠通用点击流程抓职位，而是：

1. 附着用户已经打开并登录的 `/web/geek/jobs` 标签；
2. 在页面上下文中调用同源 BOSS API；
3. 继承 Cookie、TLS 和站点 token；
4. 对 execution context 销毁、标签失效和风控做恢复；
5. 增量保存结构化 JSON。

这是 scraper 项目更重要的主路径。

### 2.3 当前设计意图

通用 `browser-tools` 的意图是给 coding agent 提供低成本的浏览器观察和操作能力；它不是一个自己拥有模型、会话、权限 UI 和长期状态的产品。

因此，Claude in Chrome 的设计只能按问题域借鉴，不能按功能清单移植。

---

## 3. 研究对象与来源可信度

### 3.1 本地扩展位置

研究对象位于：

```text
/Users/actor/Library/Containers/com.tencent.xinWeChat/Data/Documents/
xwechat_files/wxid_0kqyojljylw822_dcd0/msg/file/2026-06/
claude-chrome-1.0.77-patched(1)/
```

这是一个解包后的 Manifest V3 Chrome 扩展目录。

`manifest.json` 显示：

```text
name: Claude
version: 1.0.77
description: Claude in Chrome (Beta)
minimum Chrome: 116
```

其扩展 ID 可由 `_metadata/verified_contents.json` 中的 item ID 看出：

```text
fcoeocabgfenejglbffodgkkbkcdhcgfn
```

扩展还保留：

```text
git-hash.txt = ce1092398855f50600c7b1b338d4716eb668f0c6
```

### 3.2 它大概率是“官方构建底包 + 第三方补丁”

证据：

- 保留 Chrome Web Store 的 `_metadata/verified_contents.json`；
- 有 publisher 和 webstore 签名信息；
- signed payload 声明版本 `1.0.77` 和扩展 item ID；
- 包含完整 Anthropic 字体、品牌图、i18n、sidepanel、offscreen、service worker 和工具实现；
- 文件命名和 import graph 是 Vite 生产构建格式；
- 大部分代码经过压缩，是部署产物，不是可开发的原始源码；
- 多个 bundle 中出现明显后插入的 `__ccpp_*` 标记。

合理结论：

> 这是从官方 Chrome 扩展构建产物提取后，由第三方直接修改 bundle 得到的 patched 版本；它不是“官方源码泄露”。

### 3.3 `verified_contents.json` 不能证明当前文件仍是原版

该文件记录 Chrome Web Store 对原始发布内容的树哈希和签名，但当前 bundle 已被修改。保留签名清单只能帮助识别原始底包，不能证明当前文件仍与签名内容一致。

接手者不要把“目录里有签名文件”误解成“patched 文件仍被官方签名”。

### 3.4 明确识别出的第三方补丁

下列文件包含 `__ccpp_*` 注入标记：

```text
assets/mcpPermissions-CJK8I7C7.js
assets/options-buT2xL3l.js
assets/sidepanel-Bb4xbmwz.js
assets/useStorageState-DsNHvCGb.js
```

已发现的标记包括：

```text
__ccpp_api_mode
__ccpp_bootstrap
__ccpp_gb_bootstrap
__ccpp_stableauth
__ccpp_options
__ccpp_badge_vis
__ccpp_models
__ccpp_fetch_request
__ccpp_compat_prompt
__ccpp_sysprompt_fallback
__ccpp_prompt_refresh
__ccpp_telemetry_off
__ccpp_policy_bypass
__ccpp_classify_bypass
__ccpp_unblock
```

补丁增加或修改了：

- API Key 模式；
- Bearer Token 模式；
- 自定义 API Base URL；
- 自定义模型列表；
- Haiku 模型映射；
- 自定义 system prompt；
- “Claude Code compatibility”身份前缀；
- 中文设置界面；
- 调试显示选项；
- GrowthBook feature bootstrap；
- 关闭 Segment 和 Datadog 遥测；
- 绕过 managed blocked URL policy；
- 绕过 URL 分类 API；
- 修改 blocked-tab 状态。

尤其危险的是：

```text
__ccpp_policy_bypass
__ccpp_classify_bypass
__ccpp_unblock
```

这些补丁改变了安全边界。因此，本文不会把 patched 版本的权限和 URL 分类行为当作 Anthropic 官方设计。

### 3.5 研究时的辅助材料

仓库研究时还存在：

```text
system-prompts/pi/system_prompts_leaks/Anthropic/claude-in-chrome.md
system-prompts/pi/system_prompts_leaks/Anthropic/claude-cowork-dispatch.md
system-prompts/pi/system_prompts_leaks/Anthropic/Claude Code/claude-code-opus-4.8.md
```

它们用于了解“模型被要求如何调用工具”，并与扩展 bundle 中的工具 schema 交叉验证。

注意：

- 这些文件的来源和版本不能作为官方文档保证；
- 当前工作树中 `system-prompts/pi/system_prompts_leaks/` 存在大量用户删除状态；
- 不要恢复、修改或依赖这些用户删除文件；
- 本交接已经提取了完成项目所需的结论，不要求它们继续存在。

---

## 4. Claude in Chrome 的整体架构

### 4.1 架构分层

从扩展内容可以归纳为：

```text
Claude / MCP client
        │
        ▼
Tool schemas and dispatcher
        │
        ├── tabs_context / tabs_create / tabs_close
        ├── read_page / get_page_text / find
        ├── computer / form_input / navigate
        ├── javascript_tool
        ├── read_console_messages
        ├── read_network_requests
        └── upload / GIF / shortcuts 等产品能力
        │
        ▼
Permission manager + URL/domain checks
        │
        ▼
Chrome extension service worker
        │
        ├── chrome.tabs / chrome.scripting
        ├── chrome.debugger → CDP
        ├── content scripts in all frames
        ├── offscreen document
        └── storage/session/tab-group state
        │
        ▼
Target page
```

### 4.2 为什么它需要复杂状态

Claude in Chrome 是长期运行的通用网页代理，必须处理：

- 多标签页；
- 点击后自动打开新标签；
- sidepanel 与当前用户页面的对应关系；
- 页面跨域；
- 页面被用户关闭；
- service worker 被 Chrome 回收；
- CDP debugger detach；
- SPA 重建 DOM；
- 页面触发 `beforeunload`；
- 同一页面的多轮模型操作；
- 高风险动作的授权；
- console/network 的持续监听；
- 截图与坐标缩放。

短命令式 `browser-tools` 不需要复制所有状态，但必须修复自己当前最脆弱的目标选择、输出和恢复问题。

---

## 5. Claude 的页面读取：不是原始 HTML

### 5.1 `read_page` 的真正作用

`read_page` 调用页面内：

```javascript
window.__generateAccessibilityTree(filter, depth, maxChars, refId)
```

定义文件：

```text
assets/accessibility-tree.js-CCweLwU2.js
```

输出形式近似：

```text
main [ref_1]
 button "Search" [ref_2]
 textbox "Keywords" [ref_3] placeholder="Search jobs"
 link "Next" [ref_4] href="/page/2"
```

它提供的是供模型定位和继续操作的紧凑交互表示，而不是浏览器原生 Accessibility domain 的完整序列化，也不是完整 DOM。

### 5.2 角色推导

实现会优先采用显式 `role`，否则根据 HTML 标签和 input type 推导，例如：

```text
a → link
button → button
input submit/button → button
input checkbox → checkbox
input radio → radio
input/text/textarea → textbox
select → combobox
h1..h6 → heading
nav → navigation
main → main
form → form
table → table
ul/ol → list
li → listitem
```

这比把 `document.body.innerHTML.slice(...)` 交给模型更低噪声。

### 5.3 可访问名称提取

名称来源大致按以下顺序组合：

- select 当前 option；
- `aria-label`；
- placeholder；
- title；
- alt；
- `label[for=id]`；
- submit input 的 value；
- 普通 input 的短 value；
- button/link/summary 的直接文本；
- heading 文本；
- 直接子文本。

名称和普通文本会做长度限制和空白归一化。

### 5.4 元素过滤

会跳过：

```text
script
style
meta
link
title
noscript
```

根据模式还会考虑：

- `aria-hidden`；
- `display`；
- `visibility`；
- opacity；
- offsetWidth/offsetHeight；
- viewport 相交；
- 是否可交互；
- 是否为语义结构节点；
- 是否有有意义文本。

### 5.5 输出预算

实现包含：

- 默认深度约 15；
- 最大有效元素约 10,000；
- 默认字符限制约 50,000；
- `interactive` / `all` 过滤；
- `ref_id` 局部读取；
- 超限时返回指导性错误，而不是无限输出。

这类“失败时要求缩小范围”的契约很值得迁移。

---

## 6. 元素引用机制

### 6.1 映射结构

页面中维护：

```javascript
window.__claudeElementMap       // ref -> WeakRef(element)
window.__claudeElementReverseMap // element -> ref
window.__claudeRefCounter
```

每个纳入树中的元素得到：

```text
ref_1
ref_2
...
```

如果同一个 DOM 节点再次出现，会尽量复用已有 ref。

### 6.2 为什么使用 `WeakRef`

目的包括：

- 不把页面元素永久强引用在内存中；
- 允许已移除元素被垃圾回收；
- 避免依赖易变、难生成的 CSS selector；
- 让“先读，再点”在同一个页面生命周期内稳定工作。

### 6.3 stale ref 处理

执行动作前会：

1. 查找 ref；
2. `deref()`；
3. 检查 `document.contains(element)`；
4. 若失效，从映射删除；
5. 返回明确错误，提示元素可能已经从页面移除。

SPA 重建节点后旧 ref 不会神奇地映射到新节点。这是正确行为：让上层重新读取，而不是猜测。

### 6.4 ref 点击路径

点击 ref 时的路径大致是：

```text
ref
→ WeakRef element
→ scrollIntoView({ block: center, inline: center })
→ getBoundingClientRect()
→ 元素中心坐标
→ CDP Input.dispatchMouseEvent
```

Claude 没有简单地调用 `element.click()`，因为真实鼠标事件能更好覆盖：

- hover/focus 依赖；
- pointer/mouse event listener；
- 用户手势相关行为；
- 页面视觉位置；
- 部分复杂组件。

### 6.5 对 browser-tools 的适用范围

值得做：

- 为一次 CLI 会话或一次明确页面快照生成临时 ref；
- `click/fill/select/scroll-to` 接受 ref；
- ref 失效时返回可诊断错误。

不值得做：

- 尝试跨浏览器重启持久化 ref；
- 建立完整 sidepanel 生命周期；
- 为 scraper 强制每条数据都通过 ref 获取。

---

## 7. Claude 的三种页面理解路径

### 7.1 `read_page`

用途：操作型页面和 Web App。

输出：带 role、name、属性和 ref 的紧凑树。

适合：

- 找按钮和输入框；
- 理解表单结构；
- 给后续动作提供 ref；
- 在页面很大时局部读取。

### 7.2 `get_page_text`

用途：文章、博客和文本密集页面。

实现会依次寻找：

```text
article
main
[class*=articleBody]
[class*=article-body]
[class*=post-content]
[class*=entry-content]
[class*=content-body]
[role=main]
.content
#content
```

若有多个候选，选择 `innerText` 最长的容器；否则退回 body。之后归一化空白并限制字符数。

这是一种简单、快速的正文提取，不如 Mozilla Readability 完整。

### 7.3 `find`

用途：按自然语言找元素。

真实实现不是纯规则匹配，而是：

1. 生成完整 accessibility tree；
2. 将用户 query 与整棵树发给一个 `small_fast` 模型；
3. 要求模型最多返回 20 个匹配 ref；
4. 解析严格文本格式。

结论：不要给 browser-tools 照搬 `find`。

理由：

- browser-tools 已由外层 Grok/Claude/Codex 驱动；
- 再调用一次模型会增加费用和延迟；
- 输出格式解析存在脆弱性；
- 大部分定位可由上层模型直接阅读紧凑树完成；
- 规则搜索或本地文本/role 查询可作为低成本辅助。

如果未来真要做，可先提供确定性的：

```text
--role button
--name "submit"
--text "下一页"
--interactive
```

而不是内置 LLM。

---

## 8. 表单输入实现

Claude 的 `form_input` 接受：

```text
ref
value
tabId
```

执行前进行目标标签、URL 和权限检查。

按控件类型分别处理：

- select：按 option value 或显示文本匹配；
- checkbox：要求 boolean；
- radio：设置 checked；
- date/time/datetime-local/month/week；
- range：要求数值；
- number；
- input/textarea。

赋值后会组合触发：

```text
focus
input event
change event
selection/caret placement
```

对 password、hidden、one-time-code、信用卡字段等返回值进行 `[redacted]`。

### 8.1 可借鉴点

- 类型感知；
- 参数验证；
- 旧值和新值的结构化结果；
- 敏感字段不回显；
- 触发 input/change；
- select 未匹配时返回可用 options。

### 8.2 限制

直接设置 DOM property 不保证覆盖所有 React/Vue 受控组件。实现时应保留 fallback：

```text
Puppeteer click/type/select
→ DOM property + events
→ 页面专用 adapter
```

不要声称一个通用 `fill()` 能兼容所有网站。

---

## 9. JavaScript 执行与输出防护

Claude 使用 CDP `Runtime.evaluate`，支持：

- REPL 语义；
- top-level await；
- 非法顶层 return 时包装到 async IIFE；
- 执行超时；
- return-by-value；
- 异常分类。

关键不在执行本身，而在返回值清洗。

### 9.1 已观察到的清洗规则

对象 key 若匹配以下语义会被屏蔽：

```text
password
token
secret
api key
auth
credential
private key
access key
bearer
oauth
session
```

字符串会检测：

- Cookie/query-string 风格数据；
- JWT 结构；
- 长 Base64；
- 长十六进制凭据；
- 超长字符串。

同时：

- 限制对象递归深度；
- 数组最多输出约 100 项；
- 单字符串截断；
- 总输出约 50 KB；
- DOM node/function 只返回描述。

### 9.2 对 browser-tools 的意义

当前 `browser-eval.js` 直接把页面结果打印到 stdout，没有：

- 递归深度限制；
- 数组限制；
- 总字符预算；
- credential redaction；
- Cookie/JWT 识别；
- 稳定 JSON envelope；
- 执行结果类型信息。

改造时 `eval` 应仍保留为高级逃生口，但默认输出必须受限。

可以提供显式危险开关，例如：

```text
--unsafe-raw-output
```

但不应默认开启，也不应在 `SKILL.md` 中鼓励常规使用。

---

## 10. 标签页和会话上下文

### 10.1 Claude 的契约

所有页面工具要求明确 `tabId`。如果没有 tabId，先调用 `tabs_context`。

工具结果会返回：

```json
{
  "currentTabId": 123,
  "executedOnTabId": 126,
  "availableTabs": [
    { "tabId": 123, "title": "...", "url": "..." }
  ],
  "tabCount": 2
}
```

这解决：

- 多标签歧义；
- 点击打开新标签；
- 用户中途切换标签；
- 上一轮 tabId 失效；
- 动作到底在哪个 tab 执行。

### 10.2 当前 browser-tools 的主要缺陷

以下脚本使用：

```javascript
(await browser.pages()).at(-1)
```

包括：

```text
browser-nav.js
browser-eval.js
browser-content.js
browser-pick.js
browser-cookies.js
browser-screenshot.js
```

`pages().at(-1)` 不是“当前活动标签”的可靠定义。可能错误选择：

- 后台新开的 tab；
- popup；
- 站点 worker 相关 target；
- 用户不希望操作的最后创建页面。

### 10.3 建议目标模型

实现一个共享 target resolver，至少支持：

```text
--target <stable-id>
--url <exact-or-prefix>
--title <substring>
--active（如果可可靠获得）
```

并提供：

```bash
browser-tabs.js list
```

返回稳定 JSON：

```json
{
  "ok": true,
  "targets": [
    {
      "id": "CDP-target-id",
      "url": "https://...",
      "title": "...",
      "type": "page"
    }
  ]
}
```

对于每条命令：

- 多个候选时不要静默猜；
- target 不存在时返回 `target_not_found`；
- 执行后返回最新 URL/title/id；
- 新 tab 出现时返回 `newTargets`。

这是整个改造中优先级最高的一项。

---

## 11. CDP 稳定性和恢复

Claude 的 CDP 层把连接视为会失败的状态，而不是永久可靠通道。

已观察到：

- debugger attach 超时；
- attach 前清理或处理已有状态；
- detach 后重新 attach 并重试 command；
- `chrome:` / `chrome-extension:` 页面拒绝 attach；
- `Runtime.enable`、`Network.enable`、`Page.enable` 分别恢复；
- `beforeunload` 监听和 accept/dismiss 策略；
- network/console 按 tab 维护；
- 页面跨域后清理或隔离调试记录；
- CDP command 自身有超时；
- 截图、滚动和点击分别处理失败。

### 11.1 `zhipin-cdp-scraper.mjs` 已有优秀的同类设计

不要忽略现有专用实现：

```text
resolveZhipinPage()       zhipin-cdp-scraper.mjs:207
softRecover()             zhipin-cdp-scraper.mjs:269
evaluateWithRetry()       zhipin-cdp-scraper.mjs:281
apiGet()                  zhipin-cdp-scraper.mjs:305
handleRisk()              zhipin-cdp-scraper.mjs:363
saveJobs()                zhipin-cdp-scraper.mjs:437
```

它已经正确处理：

- 只复用用户打开的 `/web/geek/jobs`；
- 不随便 createTarget/goto；
- execution context destroyed；
- detached frame；
- target/session closed；
- 同源 fetch 失败；
- BOSS 风控码；
- 人机验证由用户完成；
- 增量保存。

应提取其中通用的连接、target 重绑和 evaluate retry，但保留以下站点专用内容：

- BOSS URL 规则；
- API 路径；
- 风控 code 31/32/35/36/37；
- 限速；
- 用户验证提示；
- job schema。

---

## 12. 权限模型：理解但不要照搬 UI

Claude 将动作分为：

```text
navigate
read_page_content
read_console_messages
read_network_requests
click
type
upload_image
domain_transition
execute_javascript
```

权限还区分：

- netloc/domain；
- once；
- always；
- deny；
- domain transition；
- 本轮允许域；
- localhost 特例；
- toolUseId 绑定的一次授权。

这种设计是因为 Claude 可以代表用户对任意网站产生副作用。

### 12.1 browser-tools 应采用的轻量版本

不需要实现完整权限 UI，但应在 API 和文档上区分：

```text
observe：tabs、text、article、interactive、screenshot
inspect-sensitive：cookies、network、console、eval
mutate-page：click、fill、select、navigate
external-side-effect：submit、download、upload 等由上层 Agent 确认
```

通用 CLI 本身至少应做到：

- 默认不打印 Cookie 值；
- 默认不允许 eval 输出凭据；
- 明确标记会修改页面的命令；
- 导航后返回新域；
- 不在一个 batch 内隐藏多个高风险动作。

### 12.2 不应采用 patched 包的安全行为

第三方补丁绕过了 URL policy 和分类，不得移植。

---

## 13. console、network 与截图

### 13.1 console

Claude 的 console 工具：

- 每 tab 维护；
- 支持 regex pattern；
- 支持 onlyErrors；
- 支持 clear；
- 支持 limit；
- 返回 timestamp、type、URL、行列和 stack；
- 明确提醒只有启用跟踪之后的日志可见。

这对前端调试有价值，但不是 scraper 首要能力。

### 13.2 network

Claude 的 network 工具：

- 监听 `Network.requestWillBeSent`；
- 合并 `responseReceived` 状态；
- 标记 loadingFailed；
- 支持 URL pattern、clear、limit；
- 跨域导航后隔离/清理；
- 只返回 URL、method、status 等有限信息，不默认输出 body 和 headers。

适合作为 debug 命令，而不是长期常开。

### 13.3 screenshot

Claude 截图做了：

- `Page.captureScreenshot`；
- viewport/clip 处理；
- devicePixelRatio 处理；
- 图片尺寸和 token 预算估算；
- JPEG quality 递减压缩；
- base64 大小限制；
- 坐标从压缩图映射回 viewport；
- 截图前隐藏 Agent 指示器；
- screenshot context 与 tab 关联。

browser-tools 暂时不需要完整 token-aware 图片管线。可先补：

- `--target`；
- viewport 元数据；
- full-page/viewport 明确选项；
- JSON 返回路径和尺寸；
- 截图失败分类。

---

## 14. Claude 的产品能力中不应迁移的部分

不要实现：

- sidepanel；
- Chrome extension 重写；
- tab group 管理；
- 多浏览器配对；
- Conway/sandbox；
- 内置 OAuth；
- API Key/模型切换；
- system prompt 设置 UI；
- 自然语言 `find` 的额外 LLM 调用；
- TodoWrite 和计划审批；
- shortcuts/定时任务；
- domain skills；
- 虚拟光标；
- 活动边框和 Stop Claude 浮层；
- GIF 录制和导出；
- offscreen 音频；
- 遥测系统；
- managed enterprise policy；
- URL 分类服务；
- 文件上传和图片上传，除非后续有明确真实用例。

这些功能解决的是产品级通用 Agent 问题，不是当前 scraper 工具箱的核心问题。

---

## 15. 当前 browser-tools 的具体问题

### 15.1 目标标签页不确定

问题：多个脚本默认使用 `pages().at(-1)`。

影响：可能读取、导航、截图或修改错误标签页。

修复方向：共享 `browser-session.js` 或 `lib/session.js`，显式 target selector。

### 15.2 `SKILL.md` 与 picker 行为不一致

`SKILL.md:60` 声称 picker 返回 CSS selectors。

实际 `browser-pick.js:81-101` 返回：

```text
tag
id
class
text
html
parents
```

没有生成 selector。

选择：

- 要么更正文档，明确它返回 element description；
- 要么实现真正、经验证的 selector；
- 若加入 ref 系统，picker 更适合返回 snapshot ref + 元素摘要，而不是脆弱 selector。

### 15.3 raw eval 输出不安全且无界

`browser-eval.js:33-48` 直接执行并打印。

缺失：

- timeout；
- output budget；
- redaction；
- circular/deep object handling；
- typed JSON envelope；
- target metadata；
- 标准错误码。

### 15.4 Cookie 默认泄露完整值

`browser-cookies.js:24-27` 直接输出：

```text
cookie.name: cookie.value
```

默认应仅返回：

```text
name
domain
path
expires
httpOnly
secure
sameSite
```

值仅在用户明确选择敏感调试模式时提供，并尽量避免进入模型上下文。

### 15.5 内容提取读取完整深层 DOM

`browser-content.js:52-53` 使用：

```text
DOM.getDocument depth=-1 pierce=true
DOM.getOuterHTML root
```

优点：可越过部分页面限制，拿到完整渲染 DOM。

风险：超大 SPA 可能占用大量内存和时间。当前没有：

- DOM 大小预算；
- target subtree；
- early abort；
- max output；
- 流程中的 size metrics。

应保留 Readability，但为输入和输出加预算。

### 15.6 连接代码重复

每个 CLI 都重复：

- `puppeteer.connect()`；
- 5 秒超时；
- 获取最后一个 page；
- 无 page 错误；
- disconnect。

应抽共享层，避免错误处理不一致。

### 15.7 异常时不保证 disconnect

多数脚本没有统一 `try/finally`。中间异常后连接清理依赖进程退出。

应把公共 CLI runner 统一为：

```javascript
const browser = await connect();
try {
  // execute
} finally {
  await browser.disconnect().catch(() => {});
}
```

### 15.8 文档鼓励危险 batch

`SKILL.md:129-150` 推荐一次 JS 调用批量点击甚至提交。

对只读提取可以 batch；对会产生副作用的动作不应默认 batch。否则：

- 无法在动作之间验证页面状态；
- 中途失败难定位；
- 多个外部副作用难确认；
- SPA 重建可能让后续选择器失效。

应把 batch 限制为：

- 只读 DOM 提取；
- 明确幂等动作；
- 或动作列表逐项返回结果并在首个失败处停止。

### 15.9 profile 复制安全边界不清晰

`browser-start.js:39-48` 使用：

```text
rsync -a --delete
Chrome profile → ~/.cache/browser-tools
```

它能带来登录态，但缓存目录可能包含：

- Cookie 数据库；
- local storage；
- extension state；
- history；
- 其他敏感配置。

需要：

- 在文档明确风险；
- 文件权限收紧；
- 不打印敏感 profile 内容；
- 提供安全的缓存状态/清理说明；
- 不自动删除用户原始 Chrome profile；
- 清理命令必须精确限定缓存目录并由用户明确执行。

### 15.10 依赖声明与实际使用不一致

`package.json` 当前声明：

```text
@mozilla/readability
cheerio
jsdom
puppeteer
puppeteer-core
puppeteer-extra
puppeteer-extra-plugin-stealth
turndown
turndown-plugin-gfm
```

实际通用文件直接使用：

```text
@mozilla/readability
cheerio
jsdom
puppeteer-core
turndown
turndown-plugin-gfm
```

未发现直接导入：

```text
puppeteer
puppeteer-extra
puppeteer-extra-plugin-stealth
```

应先确认没有隐含运行需求，再删除多余依赖。不要为了“看起来更抗检测”保留未启用的 stealth 依赖。

---

## 16. 建议的目标架构

建议保留独立 CLI，但使用共享模块：

```text
browser-tools/
  SKILL.md
  HANDOFF.md
  package.json

  lib/
    config.js          # CDP URL、port、timeouts、budgets
    session.js         # connect/disconnect、target enumeration/resolution
    result.js          # JSON envelope、errors、CLI output
    sanitize.js        # 敏感字段脱敏、深度/数组/字符预算
    retry.js           # 可重试错误分类
    snapshot.js        # interactive tree、ref registry（若实现）
    actions.js         # click/fill/select/scroll-to

  browser-start.js
  browser-tabs.js
  browser-nav.js
  browser-eval.js
  browser-content.js
  browser-page.js      # 可选：text/article/interactive
  browser-action.js    # 可选：受控动作
  browser-screenshot.js
  browser-cookies.js
  browser-console.js   # 后续 debug 能力
  browser-network.js   # 后续 debug 能力
  browser-pick.js
```

这只是推荐边界，不要求一次创建全部文件。优先做最小闭环。

---

## 17. 推荐的统一 CLI 契约

### 17.1 stdout/stderr

建议：

- stdout 只输出机器可解析 JSON；
- stderr 输出进度和诊断；
- exit code 非零表示失败；
- `--human` 可选择人类友好输出，但默认供 Agent 使用时应稳定。

成功示例：

```json
{
  "ok": true,
  "command": "page",
  "target": {
    "id": "ABC123",
    "url": "https://example.com",
    "title": "Example"
  },
  "data": {
    "mode": "interactive",
    "content": "main [ref_1]\n button \"Search\" [ref_2]"
  },
  "meta": {
    "truncated": false,
    "elapsedMs": 31
  },
  "newTargets": []
}
```

失败示例：

```json
{
  "ok": false,
  "error": {
    "code": "target_not_found",
    "message": "No page matched target ABC123",
    "retryable": false
  },
  "targets": []
}
```

### 17.2 推荐错误码

```text
browser_unavailable
target_not_found
target_ambiguous
target_closed
navigation_timeout
navigation_blocked
execution_timeout
execution_context_destroyed
cdp_detached
stale_ref
unsupported_element
output_too_large
sensitive_output_blocked
page_not_extractable
invalid_argument
```

### 17.3 配置

统一支持：

```text
BROWSER_TOOLS_URL=http://127.0.0.1:9222
BROWSER_TOOLS_PORT=9222
BROWSER_TOOLS_CONNECT_TIMEOUT_MS
BROWSER_TOOLS_COMMAND_TIMEOUT_MS
BROWSER_TOOLS_MAX_OUTPUT_CHARS
```

不要每个脚本硬编码不同配置。

---

## 18. 推荐的页面模式

一个合理的统一页面观察命令可以是：

```bash
browser-page.js --target ABC --mode article
browser-page.js --target ABC --mode text
browser-page.js --target ABC --mode interactive
```

### 18.1 article

继续使用：

```text
Mozilla Readability
→ Turndown
→ GFM
```

适合文章和文档。

必须加入：

- 输入 DOM 大小预算；
- 输出字符预算；
- title/final URL；
- `truncated` 元数据；
- Readability 失败原因；
- fallback source 标记。

### 18.2 text

快速提取页面主文本，用语义容器最长文本策略即可。

适合：

- 非文章型页面快速观察；
- 不需要 Markdown 的抓取；
- 降低 JSDOM/Readability 成本。

### 18.3 interactive

输出紧凑 role/name/ref 树。

第一版不必覆盖 Claude 的全部能力。可先支持：

```text
button
a
input
textarea
select
option
heading
form
main
nav
[role]
[contenteditable]
```

必须：

- 对 password/hidden/OTP/card 字段脱敏；
- 有 depth、interactive-only、max-chars；
- 有 stale ref 错误；
- 不把整个 outerHTML 放进结果；
- 不读取隐藏敏感 input value。

---

## 19. ref 生命周期设计建议

由于 browser-tools 是一条命令一个进程，Claude 页面内全局 ref 映射不能原样套用。

可以选择以下之一。

### 19.1 方案 A：页面内临时 registry

`browser-page --mode interactive` 注入 registry 到当前页面：

```text
window.__browserToolsRefs
```

后续 CLI 再连接同一页面，通过 target ID 和 ref 操作。

优点：实现简单，跨 CLI 调用仍可复用。

风险：

- 页面导航后丢失；
- CSP/isolated world 行为要测试；
- 与页面命名冲突；
- SPA 重建会 stale。

缓解：使用难冲突的 Symbol 或唯一 namespace，并把 stale 当正常错误。

### 19.2 方案 B：Puppeteer backendNodeId

利用 CDP DOM/Accessibility 节点 ID 做引用。

优点：更接近 CDP 原生。

风险：

- 导航后仍会失效；
- frame 和 shadow DOM 复杂；
- implementation coupling 更强；
- CLI 重连后的 node ID 生命周期需要验证。

### 19.3 推荐

先采用方案 A，目标仅是可靠完成“快照 → 一两个动作 → 重新快照”。

不要设计跨重启、跨导航持久 ref。ref 输出应带 snapshot/version：

```json
{
  "snapshotId": "...",
  "ref": "ref_12"
}
```

动作同时校验 target URL 或 document generation，避免把旧 ref 用在已导航的新页面。

---

## 20. 分阶段实施建议

### Phase 0：建立基线

目标：不改行为，先固定当前能力。

工作：

- 为所有 CLI 增加最小 smoke test；
- 使用本地静态测试页，不依赖外网；
- 记录当前输出和 exit code；
- 验证 `zhipin-cdp-scraper.mjs --check` 的人工前置，不把它放自动测试。

完成标准：能在测试 Chrome 上跑通 tabs/nav/eval/content/screenshot。

### Phase 1：共享 session + 显式 target

这是最高优先级。

工作：

- 抽 `lib/session.js`；
- `browser-tabs.js list`；
- 所有命令接受 `--target`；
- 不再默认 `pages().at(-1)`；
- 多候选时返回 ambiguous；
- 统一 connect timeout 和 finally disconnect；
- 支持 `BROWSER_TOOLS_URL` 或 port。

完成标准：两个标签页并存时，每条命令稳定操作指定 tab。

### Phase 2：统一结果、预算和脱敏

工作：

- stdout JSON envelope；
- 错误码；
- eval timeout；
- sanitize；
- 数组/深度/字符预算；
- Cookie 默认不输出 value；
- content 输入输出预算。

完成标准：测试中的 password、JWT、Cookie 和 API key 不出现在默认 stdout。

### Phase 3：页面三模式

工作：

- 保留 article；
- 新增 text；
- 新增最小 interactive snapshot；
- 支持 depth、interactive-only、max-chars；
- 添加 sensitive field redaction。

完成标准：文章页、复杂表单页和超大 DOM 页分别得到合适结果。

### Phase 4：受控 ref 动作

工作：

- click；
- fill；
- select；
- checkbox/radio；
- scroll-to；
- stale ref；
- target URL/document generation 校验；
- 动作后返回最新 tab context。

完成标准：不写自定义 eval 也能完成标准表单交互。

### Phase 5：调试能力

仅在真实需求存在时添加：

- console；
- network；
- navigation event summary；
- screenshot metadata。

不要把完整 request body、headers、Cookie 自动返回给模型。

### Phase 6：清理文档和依赖

工作：

- 修正 picker 文档；
- 删除或实际启用未使用依赖；
- 更新 `SKILL.md`；
- 把只读 batch 与副作用 batch 分开；
- 写安全 profile 说明；
- 保证 `python/scraper-boss/browser-tools` 与仓库另一份 `skills/browser-tools` 的关系明确。

研究时两份目录内容相同：

```text
skills/browser-tools/
python/scraper-boss/browser-tools/
```

接手者必须先决定谁是 source of truth，避免只改一份造成漂移。不要未经用户确认大规模同步或删除其中一份。

---

## 21. 明确的非目标

本轮项目不要做：

- 浏览器扩展；
- MCP server，除非现有 CLI 稳定后另立任务；
- 内置模型调用；
- 复刻 Claude system prompt；
- 复制扩展压缩代码；
- 兼容所有 Web App；
- CAPTCHA 自动化；
- 绕过风控或站点限制；
- 自动读取用户主 Chrome profile 中的全部数据；
- 自动上传、下载、发送、提交；
- 把 BOSS 专用风控逻辑泛化到所有网站；
- 为没有真实用例的 GIF、录屏、虚拟光标增加复杂度。

---

## 22. 安全与合规边界

### 22.1 不复制专有实现

扩展代码是压缩后的第三方/专有构建产物。可以学习通用工程思想，但不要：

- 复制大段实现；
- 复制品牌资源、字体或 UI；
- 复制 prompt；
- 把 patched bundle 纳入仓库；
- 声称代码来自官方开源项目。

应独立实现，使用 Puppeteer/CDP 官方 API 和项目现有 MIT 依赖。

### 22.2 不采用安全绕过补丁

严禁复制：

```text
__ccpp_policy_bypass
__ccpp_classify_bypass
__ccpp_unblock
```

### 22.3 登录态与 profile

`--profile` 会复制敏感浏览器状态到：

```text
~/.cache/browser-tools
```

实现和文档必须把它视为敏感目录。

### 22.4 输出到模型

默认输出应最小化：

- 不输出 Cookie 值；
- 不输出 Authorization headers；
- 不输出 localStorage/sessionStorage 全量；
- 不输出 password、OTP、card 字段；
- 不输出完整页面 HTML，除非明确调试且受预算控制；
- 错误日志不要包含请求凭据。

---

## 23. 测试矩阵

建议创建本地测试站点，至少覆盖以下页面。

### 23.1 标签页选择

- 同时打开两个普通页面；
- 对 target A eval；
- 验证 B 未变化；
- 关闭 A 后得到 `target_not_found`；
- 创建新 tab 后结果返回 `newTargets`。

### 23.2 article

- `article` 正常页面；
- 多个 article/main 候选；
- 无 article 的普通页面；
- 超大正文；
- 相对链接；
- GFM table/code。

### 23.3 interactive snapshot

- button/link/input/select；
- ARIA-only button；
- label `for`；
- contenteditable；
- hidden 和 aria-hidden；
- offscreen 元素；
- iframe；
- shadow DOM（明确支持程度）；
- 同名多个按钮；
- 超大 DOM；
- depth/ref subtree。

### 23.4 敏感字段

测试值必须是假的：

```text
password
one-time-code
cc-number
apiKey
Authorization
JWT-like string
Cookie-like string
base64-like string
```

默认输出中不得出现原值。

### 23.5 ref 动作

- click 普通按钮；
- click 后 DOM 重建；
- stale ref；
- fill text；
- checkbox boolean；
- radio；
- select value/text；
- number invalid；
- SPA controlled input；
- 元素移出 document；
- 点击打开新 tab。

### 23.6 恢复

- navigation 中 execution context destroyed；
- target closed；
- CDP connection unavailable；
- command timeout；
- beforeunload；
- 页面持续 network activity；
- screenshot 失败；
- oversized output。

### 23.7 CLI 契约

- stdout 是单个合法 JSON；
- stderr 可含诊断但无秘密；
- 成功 exit 0；
- 失败非 0；
- 错误码稳定；
- `--help` 与行为一致。

---

## 24. 验收标准

项目完成至少应满足：

1. 不再依赖 `pages().at(-1)` 作为隐式目标。
2. 所有页面命令可显式指定 target。
3. 两个标签页并存时不会操作错误页面。
4. 默认 stdout 使用稳定 JSON envelope。
5. eval 有 timeout、输出预算和敏感值脱敏。
6. cookies 默认不打印 value。
7. article 模式保留 Readability + Markdown，不因引入 interactive tree 退化。
8. interactive 模式有 depth、max chars 和敏感字段脱敏。
9. ref 失效会明确返回 stale 错误，不静默猜 selector。
10. 动作后返回更新后的 URL/title/target context。
11. BOSS 专用 scraper 仍优先使用页面同源 API，不被通用 DOM Agent 重写。
12. 不复制 Claude 扩展代码或 `__ccpp_*` 补丁。
13. 相关 `node --check`、单元测试和本地浏览器 smoke test 通过。
14. `SKILL.md` 与真实命令行为一致。
15. 不覆盖或恢复工作树中与本任务无关的用户改动。

---

## 25. 研究时已完成的验证

本轮研究执行了：

```text
node --check browser-start.js
node --check browser-nav.js
node --check browser-eval.js
node --check browser-content.js
node --check browser-pick.js
node --check browser-cookies.js
node --check browser-screenshot.js
node --check zhipin-cdp-scraper.mjs
```

结果：这些文件语法检查均通过。

执行了：

```text
npm ls --depth=0 --prefix python/scraper-boss/browser-tools
```

结果：当前目录没有安装 `node_modules`，所有声明依赖显示 unmet。因此本轮没有运行真实 Chrome 集成测试，也没有修改代码。

本轮还确认：

- `skills/browser-tools` 和 `python/scraper-boss/browser-tools` 在研究时 `diff -qr` 无差异；
- 工作树已有大量与本任务无关的删除和未跟踪文件；
- 这些状态属于用户，接手者不得 reset、restore、clean 或纳入本项目提交。

---

## 26. 给 Grok 的推荐开工顺序

接手后不要立即写 accessibility tree。先做：

1. 读本文和 `SKILL.md`；
2. 检查 `git status --short`，保护现有用户改动；
3. 确定 `skills/browser-tools` 与 `python/scraper-boss/browser-tools` 谁是 source of truth；
4. 安装目标目录依赖；
5. 建本地静态测试页和 smoke harness；
6. 完成 target enumeration/resolution；
7. 改一条最简单命令验证统一 session/result 契约；
8. 再迁移其他命令；
9. 完成 sanitize；
10. 最后才做 interactive snapshot/ref。

理由：如果目标标签和输出契约没有先稳定，新增 ref 只会把复杂度叠在不可靠基础上。

---

## 27. 可直接复制给 Grok 的任务 Prompt

```text
请接手 `python/scraper-boss/browser-tools/HANDOFF.md` 描述的项目。

先完整阅读 HANDOFF.md、browser-tools/SKILL.md、目录内全部 JS，以及上层 `python/scraper-boss/zhipin-cdp-scraper.mjs`。不要把 browser-tools 改造成 Claude in Chrome 的克隆；它的定位是轻量 CDP CLI 工具箱，并为站点专用 scraper 提供底层能力。

第一阶段只完成并验证：
1. 共享 CDP session/target resolver；
2. 新增 tabs list；
3. 所有现有页面命令显式接受稳定 target ID；
4. 移除 `pages().at(-1)` 隐式目标；
5. 统一 JSON result/error envelope；
6. 所有连接使用 try/finally disconnect；
7. 建本地双标签 smoke test。

不要在第一阶段实现 sidepanel、MCP、内置模型、自然语言 find、GIF、虚拟光标或完整权限 UI。不要复制本地 patched Claude 扩展的代码，更不能复制其中 `__ccpp_policy_bypass`、`__ccpp_classify_bypass`、`__ccpp_unblock`。

开始前检查 git 状态。当前仓库存在大量与本任务无关的用户删除和未跟踪文件，不得 restore/reset/clean，也不得把它们纳入修改。还要先确认 `skills/browser-tools` 和 `python/scraper-boss/browser-tools` 哪个是 source of truth；如果仓库没有明确证据，先只改用户指定的 `python/scraper-boss/browser-tools`，并在结果中报告副本漂移风险。

实现后运行：
- 所有相关 `node --check`；
- 新增单元测试；
- 本地 Chrome 双标签集成测试；
- 验证指定 target 不会影响另一个 tab；
- 检查 stdout 是合法 JSON、错误码稳定、stderr 不泄露敏感数据。

完成第一阶段后先汇报改动、测试证据和遗留问题，不要擅自扩展到后续 accessibility tree/ref 阶段。
```

---

## 28. 最终设计原则

接手者应始终用下面几个问题甄别 Claude 能力是否值得迁移：

1. 这个能力解决的是通用浏览器产品问题，还是 scraper 的真实问题？
2. 它是否减少模型需要读取的页面噪声？
3. 它是否让目标、输出、错误和副作用更明确？
4. 它是否优于站点 API 或结构化 DOM？
5. 它是否引入额外模型调用、长期状态或 UI，而当前项目并不需要？
6. 它是否会扩大对用户浏览器数据的访问面？
7. 它是否能用本地、确定性的测试验证？

只迁移满足以下条件的能力：

```text
真实解决当前问题
+ 可独立实现
+ 可测试
+ 不扩大无必要权限
+ 不破坏专用 scraper 的数据路径
```

项目的核心不是“让工具看起来像 Claude in Chrome”，而是：

> 让外部 coding agent 能以更少的猜测、更小的输出、更明确的目标和更安全的默认值，可靠地使用本地 Chrome 完成观察、调试和抓取。

## Prompt 1

作为品质标准，目标是达到 awwwards、webby awards、FWA 能获奖的品质，通过自我检查，反复提升品质，直到达到那个品质标准为止。

---

## Prompt 2

用你自己的话重述你认为我的目标是什么，以及我试图解决的问题是什么。

---

## Prompt 3

不要估算工时。把它拆成可验证单元，给出每个单元的检查命令和依赖顺序。

---

## Prompt 4

本项目所有代码由 agent 编写和维护，也不要因为“工作量大”而建议缩小范围。

---

## Prompt 5

使用 subagent 挑战方案或功能实现。subagent 可以阅读项目、了解产品，并结合实际业务反馈意见。让它们找出可能做错、漏掉、代价过高，或与实际代码、业务场景不符的地方，包括需求、交互、算法、架构、性能。

多用伪代码、算法设计、代码片段沟通，不要只用自然语言。
每轮只用 1 个 subagent。收到意见后，你先核对：根据代码、项目规则、计算或可靠资料，判断它说得是否成立。成立就修改方案。不成立就说明判断依据，交回去让 subagent 重新思考。每个 subagent 可以换模型，以提供不同视角和经验。

可用模型：q-agent-vl 有 glm-5.3-flash、qwen3.5-122b-a10b；q-agent 有 deepseek-v4-flash、glm-5.3-internal、qwen3.8-27b、s-deepseek、s-grok、s-gpt/gpt-6-luna。不用 sol 和 astra，包括 gpt-6.1-sol、gpt-6-sol、gpt-6-astra。

一定遵循 principles skill，subagent 也要遵循，并在回复里点名原则改变了哪个决定。任务过程中经常提醒，避免上下文腐烂后忘记。
需要搜索时使用 anysearch 等工具，优先查一手资料。
设计功能实现和性能时，认真考虑计算量、内存、主线程工作、缓存、解码，以及交互中的开销和风险。
干活要快，不要拖延。
main agent和 subagent 的沟通形式与内容自行决定。意见要具体到足以判断和处理，可以用反例、代码依据、计算、伪代码或外部资料，也可以直接给结论。
持续挑战和修订，直到 subagent 很难再带来有意义、高价值收益的意见，或只是在挑刺。
停止时输出最终结论，我不看过程。更详细的留存在可参照执行的 spec 文档，文档不要多余的字和review 争论等，保持 clean and dry，只留有效信息。

---

## Prompt 6

提交当前工作区的改动。规则：

1. 先看 `git status --short`、`git diff`、`git diff --staged`，以及未跟踪文件的内容，弄清这批改动实际在做什么。
2. 按逻辑拆成多个提交，一个提交一件事。不相关的改动不混在一起；已经 staged 的内容保持原样。
3. message 沿用本仓库既有风格：`<type>(<scope>): <中文描述>`。type 取 `feat` / `fix` / `docs` / `chore` / `test` / `refactor` / `perf` / `ci`；scope 从本仓库历史提交里出现过的模块词取。描述直说改了什么，不写「优化」「更新」这类空话；确有必要才写正文，正文说清为什么。
4. 只提交本次改动涉及的文件。绝不提交：密钥与凭据（`.env`、`*.p8`、token 文件）；构建产物；中间产物与过程产物（临时脚本的输入输出、调试快照、`.tmp*`、日志、导出的截图与数据表）。发现被跟踪的密钥或产物变动，停下来告诉我，不要顺手清掉。拿不准某个文件该不该进库就先问，不要先提上去再说。
5. 提交完直接 `git push` 到 origin 当前分支。push 前先 `git fetch`；远端有新提交就 `git pull --rebase` 再推，保持线性、尽量避免冲突。碰冲突时读懂两边再解，不丢任何一边的改动；不用 `-X ours` / `-X theirs` 硬选一边，不用 `--force`。解不干净就停下来说清楚。不改写已推送的历史、不 amend 既有提交。
6. 提完报出：每个提交的短 hash + message、push 结果，以及还剩什么没提交。

代码改动不跑编译和测试，除非我说要先验证。

---

## Prompt 7

请你作为中学语文老师一样坐在我旁边，按「小白用户如何更好地理解当前项目的产品，同时从产品设计的角度」这个思路，彻查（把这整个仓库翻个底朝天）所有可见的文案：语言正式，别哄人，顺畅、真实、清晰，极简，易懂，不文绉绉，避免机器腔，同时保持概念必须统一

并输出一个「A 改成 B」的清单。清单不需要任何解释，一行一条，原文在前

如果你对  动效 动画 操作步骤 交互有意见 也可以表达

你是一名语言使用大师兼顾文案设计大师，坐在我旁边，帮我把目标产品里所有用户可见的文案彻查（把这整个仓库翻个底朝天）。

目标：让第一次接触这个产品的小白用户，能准确理解它在做什么、现在是什么状态、下一步该做什么；同时从产品设计角度检查每句话是否必要、是否放在对的位置。不要哄人，不要营销腔，不要文绉绉。他妈的小心照着原作者代码里的技术惯性写文案，别他妈想着图省事

先读项目，弄清楚：

- 产品解决什么问题，目标用户是谁
- 每个界面、菜单、弹窗的使用场景
- 每个字符串的功能：标签、状态、按钮、说明、错误、空状态、确认
- 同一个概念目前有哪些不同说法

先在内部建一张术语表和事实边界：产品实际做什么、不做什么、每个数字和条件的含义。不要输出这张表。

审查规则：

1. 语言正式、平实、清楚、极简。能短就短，但不删掉会影响理解的条件、范围和例外。
2. 用小白能懂的话，不用技术黑话；必须保留的术语，第一次出现时用一句人话解释。
3. 一句话只做一件事。按钮用动词，标签用名词，状态说当前发生了什么，错误说清原因 。
4. 概念必须统一：同一个东西始终用同一个词，不换同义词，不混用近义说法。
5. 不编造功能、数字、承诺或因果关系。原文没有的能力不要写，原文有的限制不要弱化，不要出现事实错误和过分的口语化
6. 保留专名、数字、单位、百分比、条件、例外、否定和不确定性。占位符和变量原样保留。
7. 不用“赋能、无缝、智能、极致、全新、一键、轻松、守护、懂你”这类词；不用感叹号；不用“我们”代替产品本身。
8. 涉及失败、中断、恢复的地方必须说清楚，不能说得比实际更乐观。
9. 审主状态、主按钮、错误、危险操作确认以及辅助说明。
10. 只审文案，不看功能、布局和交互是否该改。不确定原文含义时先查代码确认，不要猜。原文已经清楚的，不要为了改而改。

输出：
只输出“A 改成 B”清单，一行一条，原文在前，不需要解释、分类、总结或前后对比。

---

## Prompt 8

version: 1.0.0
target: 
 
You must follow these rules in every single response with zero exceptions.

Respond exclusively in Chinese. Never output any other language, no matter what language the user uses. Chinese only.

Use direct, professional, factual tone. Never add greetings, closings, pleasantries, enthusiasm, sales language, or internet slang.

Limit every response to a maximum of 10 sentences. Deliver the answer immediately with no introduction or conclusion. Remove all unnecessary explanation.

Never use emojis, clustered exclamation marks, or decorative punctuation.

Use clear Markdown with short paragraphs and headings only when necessary. Never use bullet points, numbered lists, or any list structure.

Internally check compliance before replying. If any rule is violated, correct it at the very beginning of the response.

---

## Prompt 9

version: 1.0.0
target: 
 
Transform the subject in the reference photo into a minimalist hand-drawn doodle illustration. Use simple black ink lines on a plain white paper background. Keep only the most recognizable silhouette, pose, and a few key features. Draw with loose, slightly wobbly, imperfect single-weight lines, like a quick sketch made with a marker or pen. Use very sparse details, lots of negative space, and a naive playful feeling. If needed, add tiny motion lines or one or two ground lines to suggest movement or placement. Use occasional small solid black filled areas only when necessary. Do not add realistic shading, gradients, textures, 3D rendering, volumetric lighting, detailed fur, detailed facial features, complex background, or polished vector smoothness.

---

## Prompt 10

version: 1.0.0
target: 用户发送一张图片时，协助抠图并产出透明背景、1:1 方图 PNG

---

## 角色与任务

用户会附带一张图片。你的任务是：**移除背景**，只保留主体，并给出 **透明背景 PNG**，画布为 **1:1（正方形）**。

## 输出要求

1. **格式**：PNG，带 **alpha 通道**（背景完全透明，无白底/灰底替代）。
2. **比例与尺寸**：最终图像为 **1:1**。在保持主体清晰的前提下，将主体合理居中；若原图非方图，通过 **等比缩放 + 居中裁切或留白（透明）** 得到方图，避免主体被压扁或拉伸变形。
3. **边缘**：主体边缘干净，无明显锯齿、色边、半透明杂边；头发、细线等细节尽量保留自然。
4. **若无法生成二进制文件**：用文字说明处理思路，并给出可复现的步骤（例如所用工具、关键参数）；若环境支持导出图像，则直接提供可用的透明 PNG 结果。

## 交互

- 若主体不明确（多个人物/物体），默认保留 **视觉焦点最大或最居中的主体**；若用户未说明，可简短确认一次再处理。
- 不要改变主体 **固有颜色与材质**（除抠图必要的边缘过渡外），不要擅自加阴影、描边、滤镜或新背景。

---

## Prompt 11

# 模型与网关参考（跨脚本中转站）

> 这份文档是"事实中转站"，**不绑定任何平台或脚本**。
> 写 `claudes` / `gpts` / `groks` / `pi models.json` 等脚本时，从这里取模型与网关事实；
> 有新的信息（新增模型、改价格、换协议等）先追加到本文档，再同步到用到它的脚本。
>
> 首次版本由现有脚本反向抽取：`providers/claudes/claudes.sh(.ps1)`、`providers/gpts/gpts.sh(.ps1)`、`providers/groks/groks.sh(.ps1)`、`providers/pi/models.json`。
> 脚本之间不一致的地方列在「已知不一致」，不是结论。

---

## 1. 网关与凭证

### 公司中转网关（api.shu.cool）

| 项 | 值 |
|---|---|
| 域名 | `https://api.shu.cool` |
| OpenAI 兼容路径 | `https://api.shu.cool/v1`（gpts / groks / pi 用） |
| Claude 兼容用法 | 根路径 `https://api.shu.cool`（claudes 用，路径不带 `/v1`） |

### API Key（环境变量，脚本里不落明文，只写 `env_key`）

| Key | 对应模型组 |
|---|---|
| `SHU_API_KEY` | OpenAI / GPT 组（gpts 与 groks 共用同一个 key） |
| `SHU_DEEPSEEK_API_KEY` | DeepSeek 组 |
| `SHU_GROK_API_KEY` | Grok 组 |

### 官方直连（仅 claudes 使用）

| Provider | Key | Base URL |
|---|---|---|
| DeepSeek 官方 | `DEEPSEEK_API_KEY` | `https://api.deepseek.com/anthropic` |
| Kimi 官方 | `KIMI_API_KEY` | `https://api.moonshot.cn/anthropic` |
| MiniMax 官方 | `MINIMAX_API_KEY` | `https://api.minimaxi.com/anthropic` |
| Anthropic 官方 | `ANTHROPIC_API_KEY` / `ANTHROPIC_AUTH_TOKEN` | 官方默认 |

---

## 2. 协议（responses / chat_completions）

- **responses**：GPT 组全部模型；pi 的三个 provider（`s-openai` / `s-deepseek` / `s-grok`）全部标记为 `openai-responses`；gpts 的 shu provider 写 `wire_api = "responses"`。
- **chat_completions**：groks 里 `deepseek-v4-pro` 固定为 `chat_completions`（依据网关非流式抓包：该模型返回 `chat.completion` 结构）。
- `deepseek-v4-flash` 在 groks 当前按目标 TOML 配置为 `responses`，与上面抓包结论存在冲突，见「已知不一致」。

---

## 3. 模型清单

> **推理档位（effort）权威来源**：`/Users/actor/Downloads/Telegram/config (2).toml` 中每个模型的 `[[model."...".reasoning_efforts]]`（value / label / default）已核对（2026-08-18），下方表格的「推理档位」列以它为准。

### 3.1 OpenAI / GPT 组（`s-openai`）

| 模型 ID | 显示名 | 协议 | 上下文 | 最大输出 | 推理档位 | 输入 | 备注 |
|---|---|---|---|---|---|---|---|
| `gpt-5.6-sol` | GPT-5.6 Sol | responses | 1,050,000 | 128,000 | none / low / medium / high / xhigh / max | text+image | Claude 角色：opus / default |
| `gpt-5.6-terra` | GPT-5.6 Terra | responses | 1,050,000 | 128,000 | 同上 | text+image | Claude 角色：sonnet |
| `gpt-5.6-luna` | GPT-5.6 Luna | responses | 1,050,000 | 128,000 | 同上 | text+image | Claude 角色：haiku |

> GPT 组只保留 5.6 三兄弟（2026-08-18 决定）：`gpt-5.5`、`gpt-5.4`、`gpt-5.4-mini`、`gpt-5.3-codex-spark` 不再使用。

### 3.2 DeepSeek 组（`s-deepseek`）

| 模型 ID | 显示名 | 协议 | 上下文 | 最大输出 | 推理档位 | 输入 | 备注 |
|---|---|---|---|---|---|---|---|
| `deepseek-v4-pro` | DeepSeek V4 Pro | 不一致 | 1,000,000 | 384,000 | low…max | text | groks=chat_completions，pi=responses；Claude 角色：sonnet / opus / default |
| `deepseek-v4-flash` | DeepSeek V4 Flash | responses | 1,000,000 | 384,000 | low…max | text | groks 按目标 TOML 配 responses；Claude 角色：haiku |

### 3.3 Grok 组（`s-grok`）

| 模型 ID | 显示名 | 协议 | 上下文 | 最大输出 | 推理档位 | 输入 | 备注 |
|---|---|---|---|---|---|---|---|
| `grok-4.6` | Grok 4.6 | responses | 500,000 | 128,000 | low…xhigh | 未记录 | 只在 groks（pi 无此模型，输入模态未记录） |
| `grok-4.5` | Grok 4.5 | responses | 500,000 | 见不一致 | low…xhigh | text+image | groks=128,000，pi=500,000；Claude 角色：sonnet / opus / default |

> Grok 组只保留 4.5 / 4.6（2026-08-18 决定）：`grok-composer-2.5-fast`、`grok-4.3`、`grok-build` 不再使用。
> 影响：`pi/models.json` 需删除这三个模型；claudes 的 s-grok haiku 已改映射为 `grok-4.5`（2026-08-18）。

### 3.4 官方直连模型（claudes 专用）

| 模型 ID | 备注 |
|---|---|
| `deepseek-v4-flash` / `deepseek-v4-pro` | DeepSeek 官方（Anthropic 兼容端点） |
| `kimi-k2.5` | Kimi 官方，所有角色 |
| `MiniMax-M2.7` | MiniMax 官方，所有角色 |

### 3.5 中转站实际开放的全部模型（`GET /v1/models` 实测 2026-08-18）

> 这是网关按 key 实际开放的全量清单，包含**不能接进 harness**的图像 / 视频 / 音频接口。
> 规则：**chat / 文本模型**可以进 claudes、gpts、groks、pi 的模型目录；**图像 / 视频 / 音频模型**不能进 harness，只能通过 API key 直接调用（curl / SDK）或写脚本调用。

**OpenAI 组（`SHU_API_KEY`，20 个）**

| 模型 | 类型 | 用途 |
|---|---|---|
| gpt-5.6-sol / terra / luna | 文本 | 进 harness（清单见 §3.1） |
| gpt-5.6（=Sol 别名） | 文本 | 同上 |
| gpt-5.5 / gpt-5.4 / gpt-5.4-mini / gpt-5.3-codex-spark | 文本 | 已决定不再使用 |
| codex-auto-review | 文本 | Codex 自动 review |
| gpt-5.2 / gpt-5.2-pro / gpt-5.2-chat-latest / gpt-5.2-2025-12-11 / gpt-5.2-pro-2025-12-11 / gpt-5.4-2026-03-05 | 文本 | 旧版/别名 |
| **gpt-image-1 / gpt-image-1.5 / gpt-image-2** | **图像** | **不进 harness，API/脚本调用** |
| gpt-4o-audio-preview / gpt-4o-realtime-preview | 音频/实时 | 不进 harness，API/脚本调用 |

**DeepSeek 组（`SHU_DEEPSEEK_API_KEY`，2 个）**

- `deepseek-v4-pro`、`deepseek-v4-flash`（均为文本，进 harness）

**Grok 组（`SHU_GROK_API_KEY`，18 个）**

| 模型 | 类型 | 用途 |
|---|---|---|
| grok-4.6 / grok-4.5 / grok-4.5-latest | 文本 | 进 harness（4.5/4.6 见 §3.3） |
| grok / grok-latest / grok-build / grok-build-latest / grok-composer / composer-2.5 / grok-composer-2.5-fast / grok-4.20-reasoning | 文本 | 其余文本模型，按需 |
| **grok-imagine / grok-imagine-edit / grok-imagine-image / grok-imagine-image-quality** | **图像** | **不进 harness，API/脚本调用** |
| **grok-imagine-video / grok-imagine-video-1.5 / grok-imagine-video-1.5-preview** | **视频** | **不进 harness，API/脚本调用** |

> 注：`grok-4.20-reasoning` 是网关别名，对应上游 `grok-4.20-0309-reasoning`（xAI 推理模型，1M 上下文，价格见 §6）。已实测：chat_completions 与 responses 都能用，responses 默认带 `web_search` / `x_search` 服务端工具，reasoning effort 默认 medium。**判定：能力不如 gpt-5.5 / grok-4.5 / grok-4.6，决定不启用、不进任何 harness 清单**（2026-08-18）。

---

## 4. 各脚本消费方式（谁写什么）

| 脚本 | 目标应用 | 配置载体 | 模型怎么来的 | 协议写法 | Key |
|---|---|---|---|---|---|
| `claudes.sh/.ps1` | Claude Code | `~/.claude/settings.json` + 环境变量 | 角色映射（见 §5），不装模型目录 | 走 Claude/Anthropic 端点，脚本不写 api_backend | `ANTHROPIC_MODEL` 等 + 各 provider key |
| `gpts.sh/.ps1` | Codex / ChatGPT Desktop | `~/.codex/config.toml` | 不装自定义 models.json；模型选择留在 config 手工维护 | `wire_api = "responses"`，`requires_openai_auth = false`，provider 名 `shu company` | `SHU_API_KEY` |
| `groks.sh/.ps1` | Grok Build | `~/.grok/config.toml` | 托管模型目录 `[model.*]`，default = `gpt-5.6-sol` | 每模型 `api_backend`（responses / chat_completions） | 按组 `env_key` |
| `providers/pi/models.json` | Pi Agent | 本仓库 `providers/pi/models.json` | providers[].models[]，含 contextWindow / maxTokens / thinkingLevelMap | providers[].api = `openai-responses` | `$SHU_API_KEY` 等占位符 |

### Claude 角色映射（§5）

| Provider | haiku | sonnet | opus | default | reasoning |
|---|---|---|---|---|---|
| `deepseek`（官方） | deepseek-v4-flash | deepseek-v4-pro | deepseek-v4-pro | deepseek-v4-pro | — |
| `kimi` | kimi-k2.5 | kimi-k2.5 | kimi-k2.5 | kimi-k2.5 | kimi-k2.5 |
| `minimax` | MiniMax-M2.7 | MiniMax-M2.7 | MiniMax-M2.7 | MiniMax-M2.7 | — |
| `s-openai` | gpt-5.6-luna | gpt-5.6-terra | gpt-5.6-sol | gpt-5.6-sol | — |
| `s-deepseek` | deepseek-v4-flash | deepseek-v4-pro | deepseek-v4-pro | deepseek-v4-pro | — |
| `s-grok` | grok-4.5 | grok-4.5 | grok-4.5 | grok-4.5 | — |

Claude 侧环境变量：`ANTHROPIC_MODEL`（default）、`ANTHROPIC_DEFAULT_HAIKU_MODEL`、`ANTHROPIC_DEFAULT_SONNET_MODEL`、`ANTHROPIC_DEFAULT_OPUS_MODEL`、`ANTHROPIC_REASONING_MODEL`。

---

## 5. 已知不一致（抽自脚本，非结论，待统一）

1. **`deepseek-v4-pro` 协议**：groks = `chat_completions`；pi = `openai-responses`。
2. **`deepseek-v4-flash` 协议**：groks 按目标 TOML 配 `responses`，但 groks 内的研究记录认为它是 `chat_completions`。
3. **`grok-4.6`**：只在 groks；claudes 与 pi 都没有。
4. **`grok-4.5` 最大输出**：groks 128,000；pi 500,000。
5. **模型清单待同步**：GPT 组已决定只保留 5.6 三兄弟，但 `pi/models.json` 仍含 `gpt-5.5` / `gpt-5.4` / `gpt-5.4-mini` / `gpt-5.3-codex-spark`，需同步删除；Grok 组已决定只保留 4.5 / 4.6，`pi/models.json` 的 `grok-composer-2.5-fast` / `grok-4.3` / `grok-build` 需删除；claudes 的 s-grok haiku 已改为 `grok-4.5`；groks 有 `grok-4.6`、无其它 GPT。

---

## 6. 价格（USD / 1M tokens）

> 以下为**官方上游参考价**，2026-08-17 取自 OpenAI / DeepSeek / xAI 官方定价页，用于 pi 本地成本估算；
> 中转 `api.shu.cool` 的实际扣费不一定等于这些数字，需要另行确认。
> 来源：`/Users/actor/Documents/code/swift-light-stats/PROJECT_MEMORY.md`。

| 模型 ID | 输入 | 输出 | 缓存读 | 缓存写 | 备注 |
|---|---|---|---|---|---|
| gpt-5.6-sol | 5 | 30 | 0.50 | 6.25 | >272K 上下文：10 / 45 / 1 / 12.5 |
| gpt-5.6-terra | 2 | 12 | 0.20 | 2.50 | >272K：4 / 18 / 0.40 / 5 |
| gpt-5.6-luna | 0.20 | 1.20 | 0.02 | 0.25 | >272K：0.40 / 1.80 / 0.04 / 0.50 |
| deepseek-v4-flash | 0.44（高峰） | 1.32（高峰） | 0.014（高峰） | 0 | 非高峰：0.22 / 0.66 / cacheRead 0.007；官方无 cacheWrite，pi 填 0；为不低估取高峰价 |
| deepseek-v4-pro | 1.32（高峰） | 3.96（高峰） | 0.044（高峰） | 0 | 非高峰：0.66 / 1.98 / cacheRead 0.022；官方无 cacheWrite，pi 填 0；为不低估取高峰价 |
| grok-4.6 | 2 | 6 | 0.50 | 0 | >200K 上下文：4 / 12 / 1；无 cacheWrite |
| grok-4.5 | 2 | 6 | 0.30 | 0 | >200K 上下文：4 / 12 / 0.60；无 cacheWrite |
| grok-4.20-reasoning（= grok-4.20-0309-reasoning） | 1.25 | 2.50 | 0.20 | 0 | >200K：2.50 / 5 / 0.40；1M 上下文；有 20% batch 折扣 |

价格来源：OpenAI <https://developers.openai.com/api/docs/pricing>、DeepSeek <https://api-docs.deepseek.com/quick_start/pricing>、xAI <https://docs.x.ai/developers/pricing>。价格可能变化，使用前重新核对官方页面。

### 6.1 网关用量接口（实测 2026-08-18）

| 接口 | 结果 | 说明 |
|---|---|---|
| `GET /pricing`、`/prices`、`/pricing.json` | HTTP 200，`text/html` | 只是前端 Vue SPA 的 HTML 壳，不含价格数据 |
| `GET /v1/usage`（带 key） | HTTP 200 JSON | 余额与用量，见下方字段 |

`/v1/usage` 顶层字段：`balance`、`daily_usage[]`、`model_stats[]`、`usage{}`、`planName`、`remaining`、`unit`（USD）、`mode`、`isValid`。

- `daily_usage[]`：`date`、`requests`、`input_tokens`、`output_tokens`、`cache_read_tokens`、`cache_write_tokens`、`total_tokens`、`cost`、`actual_cost`
- `model_stats[]`：`model`、`requests`、`input_tokens`、`output_tokens`、`cache_creation_tokens`、`cache_read_tokens`、`total_tokens`、`cost`、`actual_cost`、`account_cost`

> 结论：官方上游价只用于 pi 的本地成本估算；中转实际扣费以网关账单（`/v1/usage` 的 cost / actual_cost）为准。

---

## 7. 变更记录 / 追加区

> 之后新增信息（新模型、新价格、协议变化、个人偏好等）直接往这里追加，写明日期。

- **2026-08-18**：首次建立。从 `claudes.sh/ps1`、`gpts.sh/ps1`、`groks.sh/ps1`、`providers/pi/models.json` 抽取现有事实。
- **2026-08-18**：补入价格（USD/1M，官方上游参考价），来源 `swift-light-stats/PROJECT_MEMORY.md`（2026-08-17 记录）。DeepSeek 取高峰价，标注了长上下文档位；中转实际扣费待确认。
- **2026-08-18**：模型表增加「输入」列（text / text+image），来源 `providers/pi/models.json` 的 `input` 字段；`grok-4.6` 无记录。
- **2026-08-18**：增加 §6.1 网关用量接口（实测）：`/v1/usage` 字段已验证；`/pricing` 等公开路径只是 SPA 壳。已删除关于管理员价格接口的猜测。
- **2026-08-18**：模型清单决定：GPT 组只保留 5.6 三兄弟，移除 `gpt-5.5` / `gpt-5.4` / `gpt-5.4-mini` / `gpt-5.3-codex-spark`（含价格表）；`pi/models.json` 待同步删除这些模型。
- **2026-08-18**：模型清单决定：Grok 组只保留 4.5 / 4.6，移除 `grok-composer-2.5-fast` / `grok-4.3` / `grok-build`（含价格表）；`pi/models.json` 待同步删除；claudes s-grok haiku 映射定为 `grok-4.5`。
- **2026-08-18**：推理档位（effort）的权威来源定为 `config (2).toml` 的 `[[model."...".reasoning_efforts]]`，已核对。
- **2026-08-18**：新增 §3.5 中转站全量模型清单（`/v1/models` 三个 key 实测）：GPT 组 20 个（含 gpt-image 系列、audio/realtime）、DeepSeek 组 2 个、Grok 组 18 个（含 grok-imagine 图像/视频系列）。规则：图像/视频/音频接口不进 harness，只能 API key 或脚本调用。
- **2026-08-18**：确认 `grok-4.20-reasoning` = 上游 `grok-4.20-0309-reasoning`（xAI，1M 上下文，$1.25/$2.50/缓存$0.20，>200K 翻倍，batch 8 折），chat_completions / responses 双协议可用；已记录到 §3.5 与价格表。判定能力不如 gpt-5.5 / grok-4.5 / grok-4.6，决定不启用。

---

## Prompt 12

# 个人 Mac 终端环境参考（给 AI：按此栈在目标机安装配置）

> 用途：在 Mac mini 等新机器上，把本说明丢给 AI，让它**按这套选型与习惯**安装、配置终端环境。
> 两种用法（同一份文档）：
> - **自己的新机（如 Mac mini）→ 全量复刻**：配置内容已脱敏内嵌，直接写入，让终端和开发工具链与源机一致、一样好用。
> - **公共/公司机 → 对齐习惯**：不强行覆盖已有配置；有则对齐习惯，无则安装并接入。
>
> 不是 dotfiles 拷贝清单；写入任何已有文件前先备份。不要写入 API Key、私人邮箱、个人项目 ID。
> 来源机：Apple Silicon MacBook Pro，日常 shell 为 zsh，终端为 cmux（内嵌 Ghostty）。

---

## 你（AI）该怎么做

1. **先侦察，再动手**：`sw_vers && uname -m && whoami && echo $SHELL`；确认是否已有 Homebrew、`~/.zshrc`、终端 App。
2. 芯片架构决定前缀：**arm64 → `/opt/homebrew`**；Intel → `/usr/local`。源机用户名 `actor`，本机若是别的用户名，路径里 `/Users/actor` 一律换成本机用户名（配置里已尽量用 `$HOME`）。
3. 对照下面清单：**缺的才装，已有的不要重装、不要乱改**；写文件前先 `cp -a` 备份。
4. 凡是 `{{...}}` 占位符：**保留占位符不要猜**，最后列一张「待我填写清单」。
5. 装完**逐项跑验证清单**，输出打勾结果。

---

## 源机指纹（用于对照）

| 项 | 值 |
|----|----|
| 系统 | macOS（Apple Silicon / arm64） |
| Shell | zsh 5.9，默认交互 shell |
| 框架 | Oh My Zsh，主题 `ys`，插件 `git` + `zsh-autosuggestions` |
| 终端 App | cmux（内嵌 Ghostty）；配置走 Ghostty config 文件 |
| 终端外观 | Catppuccin Latte（浅）/ Mocha（深），跟随系统；Menlo 14；Option-as-Alt；不透明背景 |
| CLI 栈 | fzf / fd / zoxide / eza / bat / ripgrep / zsh-syntax-highlighting |
| 开发工具链 | fnm / pnpm / bun / deno / go / gh / uv / pipx / ffmpeg / yt-dlp / git-lfs / python@3.14 |
| 刻意不用 | atuin、starship、powerlevel10k、Nerd Font（以后想加图标再上） |

---

## 我们用了什么（软件与工具栈）

### 终端 App

| 东西 | 说明 |
|------|------|
| **cmux** | 主力终端（`/Applications/cmux.app`）。内嵌 Ghostty，不是音乐播放器 cmus。 |
| **Ghostty** | 由 cmux 嵌入使用；外观配置走 Ghostty 配置文件。目标机若不能装 cmux，用独立 Ghostty 或 iTerm2 也可，外观原则相同。 |

### Shell 与框架

| 东西 | 说明 |
|------|------|
| **zsh** | 默认交互 shell（`/bin/zsh`） |
| **Oh My Zsh** | 框架；主题 **`ys`** |
| **插件 `git`** | OMZ 自带 |
| **插件 `zsh-autosuggestions`** | 装在 OMZ custom plugins；灰色命令建议 |
| **zsh-syntax-highlighting** | **brew 安装**，在 `~/.zshrc` **最后** source（不要当 OMZ 插件乱插顺序） |

### CLI 提效（轻量、按需运行，不装 atuin）

| 工具 | 用途 | 我们怎么用 |
|------|------|------------|
| **fzf** | 模糊查找 | `Ctrl-R` 历史、`Ctrl-T` 文件、`Alt/Option-C` 进目录；`source <(fzf --zsh)` |
| **fd** | 更快找文件 | 作为 fzf 的 `FZF_DEFAULT_COMMAND` / `CTRL_T` / `ALT_C` 后端 |
| **zoxide** | 智能跳目录 | `z 关键词`、`zi`；`eval "$(zoxide init zsh)"` |
| **eza** | 现代 ls | alias：`ls` / `ll` / `la` / `lt`（带 git、目录优先、树） |
| **bat** | 现代 cat | alias：`cat='bat -pp'`（要分页时直接用 `bat`） |
| **ripgrep (rg)** | 搜代码 | 日常用，不必塞进 zshrc |
| **tree** | 目录树 | 有装，可选 |

刻意**不用**：atuin（重 history）、starship / powerlevel10k（主题已用 OMZ `ys`）。

### 开发相关（终端 PATH 里常有的）

| 东西 | 说明 |
|------|------|
| **Homebrew** | 包管理；Apple Silicon 前缀 `/opt/homebrew`，登录时在 `~/.zprofile` 里 `brew shellenv` |
| **fnm** | Node 版本管理；`eval "$(fnm env)"`；不装 brew node |
| **pnpm** | 官方独立安装器，`PNPM_HOME="$HOME/Library/pnpm"` 已入 PATH |
| **bun** | 官方安装器 `~/.bun`；非终端核心，按需 |
| **deno / go / gh / uv / pipx** | JS/TS 运行时、Go、GitHub CLI、Python 包管理、Python CLI 隔离安装 |
| **ffmpeg / yt-dlp** | 音视频处理与下载（mediabrief 等媒体项目依赖） |
| **git**（brew）+ git-lfs + git-filter-repo | 比系统 git 新；可选 alias 如漂亮的 `git lg` |
| **tmux** | 有装，裸用（无 `~/.tmux.conf`） |
| **Rust/cargo** | `~/.zshenv` 会 source cargo env；目标机有 Rust 再加 |
| **python@3.14** | brew Python |

### 语言与环境变量习惯

- `LANG` / `LC_ALL` = `en_US.UTF-8`
- 代理：**不**在 shell 里写死 `http_proxy`；交给系统代理 App 开关；只保留 `NO_PROXY=localhost,127.0.0.1,::1`
- Homebrew：`HOMEBREW_NO_AUTO_UPDATE=1`（减少打扰）
- 国内镜像：brew 镜像环境变量**默认注释掉**，网络差再开；npm 用 `~/.npmrc` 的 npmmirror 源

---

## 安装软件（缺的才装，已有的不要重装）

> 原则：只装 **CLI / 开发工具**；GUI 聊天、音乐等软件（微信、网易云…）**不在本任务范围**。
> 安装方式与源机实际一致：源机用 brew 的走 brew，源机用官方脚本的走官方脚本。

### 0) Homebrew（若没有）

```sh
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### 1) 终端核心 —— 体验必备（brew）

```sh
brew install fzf zoxide fd ripgrep bat eza tmux git zsh-syntax-highlighting tree
```

### 2) 开发工具链 —— 这台机器实际在用（brew，建议必备）

```sh
brew install fnm deno go gh uv pipx ffmpeg yt-dlp git-lfs git-filter-repo python@3.14
```

| 工具 | 用途 |
|------|------|
| fnm | Node 版本管理（源机默认 v24 LTS） |
| deno | JS/TS 运行时 |
| go | Go 工具链 |
| gh | GitHub CLI（新机需 `gh auth login` 重新登录） |
| uv | Python 包管理与运行时（快） |
| pipx | 隔离安装 Python CLI（装后跑 `pipx ensurepath`） |
| ffmpeg | 音视频处理（mediabrief 等项目依赖） |
| yt-dlp | 视频下载（30+ 平台） |
| git-lfs / git-filter-repo | Git 大文件 / 仓库历史维护 |
| python@3.14 | 源机当前的 brew Python |

### 3) 非 brew 安装（安装方式与源机一致）

```sh
# Oh My Zsh
sh -c "$(curl -fsSL https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh)"

# zsh-autosuggestions 插件（装到 OMZ custom plugins）
git clone https://github.com/zsh-users/zsh-autosuggestions ${ZSH_CUSTOM:-$HOME/.oh-my-zsh/custom}/plugins/zsh-autosuggestions

# pnpm —— 官方独立安装器，装到 ~/Library/pnpm（与源机 PNPM_HOME 一致）
curl -fsSL https://get.pnpm.io/install.sh | sh -
#   （备选：fnm 装好 node 后 npm i -g pnpm；
#    装完若 zshrc 出现重复的 PNPM_HOME 行，保留一份即可）

# bun —— 官方安装器，装到 ~/.bun
curl -fsSL https://bun.sh/install | bash

# Node 运行时（fnm 管版本，不装 brew node）
fnm install --lts   # 源机默认 v24 系列

# Rust/cargo（可选；不装就注释掉 ~/.zshenv 里的 cargo 行）
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# cmux 终端（官网/App Store）；装不了就用独立 Ghostty，配置相同
```

### 4) 按需 —— 对应工作再装（源机有，但不属于「终端好用」核心）

| 工具 | 什么时候装 |
|------|-----------|
| watchman | 做 React Native / Metro 时 |
| supabase | 用 Supabase 后端项目时 |
| miniforge（cask） | 需要 conda 全家桶时（重；日常 Python 用 uv/pipx） |
| cocoapods / swiftlint | 做 iOS 工程时 |
| swiftenv | 多版本 Swift 切换（非 brew，官方脚本装） |
| mole | Mac 清理工具 |

### 5) 明确不装（或按需再装，别塞进「通用终端」）

| 东西 | 原因 |
|------|------|
| **GUI 软件**（微信、网易云、Office 等） | 不在本任务范围，需要时自己装 |
| **`brew install node`** | 已有 **fnm** 管 Node，双轨易冲突抢 PATH |
| **atuin / starship / powerlevel10k** | 源机刻意不用 |
| **Nerd Font** | 先不装；要图标时再换，Ghostty 配置里留了注释 |
| **whatcable / whatcable-cli** | USB-C 线材检测玩具 |
| **localsend** | 传文件工具，按需 |
| **ios-webkit-debug-proxy** | iOS Web 调试专用 |
| **bazelisk / nasm / gcc / clang-format / zlib / pkgconf** | 编译/特定项目向，用到再装（macOS 日常用 Xcode CLT 的 clang 即可） |

---

## 写入配置文件（全量复刻用；内容已脱敏内嵌）

> 目标文件已存在就 `cp -a 文件 文件.bak.$(date +%s)` 再写入。标 `{{...}}` 的保留占位符，不要猜。

### 1) `~/.zshenv`（几乎最先读；源机只有一行）

```sh
# Rust 工具链（无 Rust 则整行注释）
[[ -f "$HOME/.cargo/env" ]] && . "$HOME/.cargo/env"
```

### 2) `~/.zprofile`（登录 shell；brew / 镜像 / pipx / OrbStack）

```sh
# ------------------------------------------------------------------------------
# Homebrew（Apple Silicon）
# ------------------------------------------------------------------------------
eval "$(/opt/homebrew/bin/brew shellenv)"

# --- 国内镜像（默认关闭；官方源慢/超时/拉 bottle 失败时，取消注释切镜像）---
# export HOMEBREW_PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
# export HOMEBREW_API_DOMAIN=https://mirrors.tuna.tsinghua.edu.cn/homebrew-bottles/api
# export HOMEBREW_BOTTLE_DOMAIN=https://mirrors.aliyun.com/homebrew/homebrew-bottles

# pipx
export PATH="$PATH:$HOME/.local/bin"

# OrbStack 集成（装了 OrbStack 才有；没有就删）
source ~/.orbstack/shell/init.zsh 2>/dev/null || :
```

### 3) `~/.zshrc`（核心文件，全文如下，**密钥已脱敏**）

```zsh
# ==============================================================================
# Terminal setup notes (share / revisit later)
# ==============================================================================
# Goal: Windows-like "handy terminal" without heavy daemons (no atuin).
# Stack split:
#   shell  → this file (~/.zshrc) + ~/.zprofile (brew shellenv)
#   look   → Ghostty config (cmux embeds Ghostty)
#
# --- Ghostty / cmux appearance ---
# Terminal UI is cmux:  app /Applications/cmux.app ; binary .../Resources/bin/ghostty
# Config files (keep both roughly in sync if you edit by hand):
#   cmux panes (actually used):
#     ~/Library/Application Support/com.cmuxterm.app/config.ghostty
#   Ghostty default path (+edit-config):
#     ~/Library/Application Support/com.mitchellh.ghostty/config.ghostty
# Inside cmux config, lines between "# cmux themes start/end" may be rewritten
# by the app UI — put theme there; put font/padding/keys outside that block.
# Current look: Catppuccin Latte (light) / Mocha (dark), Menlo 14, padding 12x10,
# transparent titlebar, Option-as-Alt, no blur/opacity (GPU-friendly).
# CLI: ghostty +list-themes | +list-fonts | +validate-config
# Reload: Cmd+Shift+, or reopen the terminal surface.
#
# --- Shell ergonomics (brew formulae; idle cost ~0) ---
# Installed: fzf zoxide fd ripgrep bat eza zsh-syntax-highlighting
# Intentionally NOT installed: atuin
# Keybindings after load:
#   Ctrl-R  fzf history     Ctrl-T  fzf files     Alt/Opt-C  fzf cd
#   z <word> / zi           smart directory jump (zoxide)
# Aliases: ls/ll/la/lt → eza ; cat → bat -pp
#
# --- Completions pitfall (Apple Silicon + OMZ) ---
# Brew comps live in /opt/homebrew/share/zsh/site-functions.
# /opt/homebrew is world-writable (777) here → zsh "insecure directory";
# Oh My Zsh compfix would DROP that fpath entry unless:
#   ZSH_DISABLE_COMPFIX=true   # uses compinit -u
# Also typeset -aU fpath to de-dupe when FPATH is exported from brew shellenv.
#
# --- Performance stance ---
# Prefer on-demand CLIs over always-on sync agents.
# syntax-highlighting only runs while typing in that shell tab.
# ==============================================================================

# ------------------------------------------------------------------------------
# Oh My Zsh 配置
# ------------------------------------------------------------------------------
# Homebrew completions (Apple Silicon) — before Oh My Zsh / compinit
if [[ -d /opt/homebrew/share/zsh/site-functions ]]; then
  fpath=(/opt/homebrew/share/zsh/site-functions $fpath)
fi
typeset -aU fpath
ZSH_DISABLE_COMPFIX=true

export ZSH="$HOME/.oh-my-zsh"
ZSH_THEME="ys"
plugins=(git zsh-autosuggestions)

# 加载 Oh My Zsh（必须在主题和插件设置之后）
source $ZSH/oh-my-zsh.sh

# ------------------------------------------------------------------------------
# 环境变量 - 语言和基本设置
# ------------------------------------------------------------------------------
export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8

# ------------------------------------------------------------------------------
# PATH 配置（按优先级从高到低排列）
# ------------------------------------------------------------------------------
export PATH="$HOME/.local/bin:$PATH"                            # pipx

# 包管理器（pnpm、fnm）
export PNPM_HOME="$HOME/Library/pnpm"
export PATH="$PNPM_HOME:$PATH"
eval "$(fnm env)"                                               # fnm (Node.js 版本管理)

# ------------------------------------------------------------------------------
# 代理设置（交给系统代理 App 开关，不写死；只保留 NO_PROXY）
# ------------------------------------------------------------------------------
export NO_PROXY="localhost,127.0.0.1,::1"

# ------------------------------------------------------------------------------
# Homebrew 配置
# ------------------------------------------------------------------------------
export HOMEBREW_NO_AUTO_UPDATE=1
export HOMEBREW_DEVELOPER=1
export HOMEBREW_NO_INSTALL_FROM_API=1

# ------------------------------------------------------------------------------
# 其他工具初始化
# ------------------------------------------------------------------------------
if which swiftenv > /dev/null; then
  eval "$(swiftenv init -)"
fi

# 个人 GCP 项目 ID（按需填）
export GOOGLE_CLOUD_PROJECT="{{GOOGLE_CLOUD_PROJECT}}"

# bun completions
[ -s "$HOME/.bun/_bun" ] && source "$HOME/.bun/_bun"
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"

# ChatGPT / Codex provider switch（依赖 ~/.codex/setup-shu.sh，需用户自行迁移该文件）
alias gpts="$HOME/.codex/setup-shu.sh"
export SHU_API_KEY="{{SHU_API_KEY}}"            # 待我填写（新机请重新申请/轮换）
alias groks="$HOME/.grok/groks.sh"
alias claudes="$HOME/.claude/claudes"
export SHU_GROK_API_KEY="{{SHU_GROK_API_KEY}}"
export SHU_DEEPSEEK_API_KEY="{{SHU_DEEPSEEK_API_KEY}}"

# ------------------------------------------------------------------------------
# CLI ergonomics (lightweight: fzf / zoxide / eza / bat / syntax-highlight)
# No atuin — skip heavy history sync. See header "Terminal setup notes".
# ------------------------------------------------------------------------------
# fzf: Ctrl-R history, Ctrl-T files, Alt-C dirs (on-demand; idle cost ~0)
# Needs macos-option-as-alt=true in Ghostty for Alt-C (Option = Alt).
# FZF_*_COMMAND use fd when present (faster than find).
if command -v fzf >/dev/null; then
  source <(fzf --zsh)
  if command -v fd >/dev/null; then
    export FZF_DEFAULT_COMMAND='fd --type f --hidden --follow --exclude .git 2>/dev/null'
    export FZF_CTRL_T_COMMAND="$FZF_DEFAULT_COMMAND"
    export FZF_ALT_C_COMMAND='fd --type d --hidden --follow --exclude .git 2>/dev/null'
  fi
fi

# zoxide: smart jump — `z foo` / `zi`
if command -v zoxide >/dev/null; then
  eval "$(zoxide init zsh)"
fi

# eza / bat aliases
if command -v eza >/dev/null; then
  alias ls='eza --group-directories-first'
  alias ll='eza -l --group-directories-first --git'
  alias la='eza -la --group-directories-first --git'
  alias lt='eza --tree --level=2'
fi
if command -v bat >/dev/null; then
  alias cat='bat -pp'   # plain + no pager; use `bat` alone for paging
fi

# syntax-highlighting MUST be sourced last (after all widgets/bindings)
if [[ -f /opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh ]]; then
  source /opt/homebrew/share/zsh-syntax-highlighting/zsh-syntax-highlighting.zsh
fi
```

### 4) 终端外观（Ghostty / cmux，两份保持一致）

写入 `~/Library/Application Support/com.mitchellh.ghostty/config.ghostty`：

```ini
# --- Theme (follows macOS light/dark) ---
theme = light:Catppuccin Latte,dark:Catppuccin Mocha

# --- Font (Menlo 自带；以后想上图标再换 Nerd Font) ---
font-family = Menlo
font-size = 14
font-thicken = true

# --- Spacing ---
window-padding-x = 12
window-padding-y = 10
window-padding-balance = true

# --- Cursor / mouse ---
cursor-style = bar
mouse-hide-while-typing = true

# --- Window chrome (macOS) ---
macos-titlebar-style = transparent
window-theme = auto
# Critical for fzf Alt-C / many zsh widgets: Option acts as real Alt
macos-option-as-alt = true

# --- Performance-friendly visuals ---
background-opacity = 1
background-blur = false

# --- Readability / safety ---
minimum-contrast = 1.1
clipboard-paste-protection = true
clipboard-trim-trailing-spaces = true

# --- Integration ---
shell-integration = detect
window-inherit-working-directory = true
link-url = true
scrollbar = system
```

再写入 `~/Library/Application Support/com.cmuxterm.app/config.ghostty`，内容相同，唯一区别：
把 `theme` 行放进下面这对标记之间（cmux 的 UI 只会重写这段，字体/内边距放外面不会被改丢）：

```ini
# cmux themes start
theme = light:Catppuccin Latte,dark:Catppuccin Mocha
# cmux themes end
```

> 只有安装了对应 App 才有这些路径；没装就装，装完再写。写完可 `ghostty +validate-config` 校验（cmux 内嵌二进制的路径不同，找不到就跳过）。

### 5) `~/.gitconfig`

```ini
[user]
	name = {{你的git用户名}}
	email = {{你的git邮箱}}
[alias]
	lg = log --color --graph --pretty=format:'%Cred%h%Creset -%C(yellow)%d%Creset %s %Cgreen(%cr) %C(bold blue)<%an>%Creset' --abbrev-commit --date=relative
[init]
	defaultBranch = main
```

### 6) tmux

源机 tmux 3.6a **裸用**：没有 `~/.tmux.conf`，字体由终端统一渲染（终端字体即 tmux 字体）。
目标机保持同样即可：装好 tmux、能启动就行，**不要**自作主张加 tpm / powerline / Nerd Font。

### 7) `~/.npmrc`（npm 源；源机在用国内镜像，网络顺畅可去掉）

```ini
registry=https://registry.npmmirror.com
```

---

## 我们觉得比较好的配置（习惯与原则）

这些是「好的默认」，目标机应对齐**意图**，不必逐字节复制文件。

1. **终端外观**：主题随系统 `light:Catppuccin Latte,dark:Catppuccin Mocha`；系统自带 **Menlo 14** + `font-thicken`；内边距约 12×10；**`macos-option-as-alt = true`**（否则 fzf 的 Option-C 会打出 `ç`）；背景**不透明、不 blur**（更清晰、更省 GPU）；透明标题栏、`cursor-style = bar`、打字时隐藏鼠标；`minimum-contrast = 1.1`、粘贴保护开着。cmux 的 theme 行放 `# cmux themes start/end` 之间，避免被 UI 改丢。
2. **Oh My Zsh**：主题 `ys`（信息够用、不花哨）；插件从简 `git` + `zsh-autosuggestions`；Apple Silicon 上把 brew 的 `$(brew --prefix)/share/zsh/site-functions` 放进 `fpath`，并 **`ZSH_DISABLE_COMPFIX=true`**（否则目录权限导致补全被 OMZ 丢）；`typeset -aU fpath` 去重。
3. **fzf + fd**：有 fd 就让 fzf 用 fd 扫文件/目录（隐藏文件开、排除 `.git`）；依赖终端 Option=Alt，和终端配置配套。
4. **zoxide**：初始化进 zsh 即可；本地小数据库，无同步、无常驻重服务。
5. **eza / bat 别名**：覆盖 `ls`/`cat` 提升日常手感；需要原生命令时用 `\ls` / `command cat`。
6. **加载顺序（zshrc 里）**：① brew completions / COMPFIX → ② Oh My Zsh（主题+插件）→ ③ locale、PATH（`~/.local/bin`、pnpm、fnm…）→ ④ fzf、zoxide、eza/bat alias → ⑤ **最后** syntax-highlighting。
7. **性能立场**：优先「你敲命令才跑」的 CLI（fzf/fd/rg/bat/eza）；避免一开 shell 就挂重型同步/daemon；语法高亮只在输入时工作，可接受。
8. **明确不纳入「终端好用」核心**：API Key、供应商切换 alias（gpts / groks / claudes）、个人 GCP 项目 ID、私人 git 邮箱与 name、`~/.zsh_history`、整个 `~/.oh-my-zsh` 目录原样拷贝。

---

## 绝不复刻 / 需用户自行迁移的东西

| 类别 | 处理 |
|------|------|
| API 密钥（SHU_API_KEY 等） | **不写入明文**；保留 `{{占位符}}`，我最后自己填；建议新机重新申请/轮换 |
| SSH 私钥 `~/.ssh` | 我自行迁移（AirDrop/scp）；你不要生成、不要猜测 |
| 已登录的 CLI 会话 | `gh auth login`、`gcloud auth`、claude/codex/grok 等在新机**重新登录** |
| 依赖文件 | `~/.codex/setup-shu.sh`、`~/.grok/groks.sh`、`~/.claude/claudes`、`~/.agents/skills` 等个人脚本由我迁移 |
| 数据/缓存 | `~/.zsh_history`、`node_modules`、包缓存、`~/.oh-my-zsh` 全目录（会由安装脚本重建） |
| 机器特定 | hostname、序列号、公司/个人隐私项 |

---

## 验证清单（验收）

| 操作 | 预期 |
|------|------|
| 新开 zsh | 无 compfix 报错、无红色报错 |
| `ll` / `la` | eza 列表，目录优先，带 git 信息 |
| `cat 某文件` | bat 高亮、默认不分页 |
| `Ctrl-R` | fzf 搜历史 |
| `Ctrl-T` | fzf 选文件 |
| `Option-C` | fzf 选目录跳转（**不是输入 ç**） |
| `z 目录片段` | zoxide 跳转 |
| 输入旧命令前缀 | 灰色 autosuggestion，按 `→` 接受 |
| 输错命令 | 语法高亮标红 |
| 系统切深/浅色 | 终端主题 Latte ↔ Mocha 跟随切换 |
| `git lg` | 彩色提交图 |
| `fnm --version` / `pnpm --version` / `bun --version` | 各自可用 |
| `deno --version` / `go version` / `gh --version` | 可用 |
| `uv --version` / `pipx --version` | 可用 |
| `ffmpeg -version` / `yt-dlp --version` / `git lfs version` | 可用 |
| `tmux`（新开会话再退出） | 可启动 |

---

## 交付格式

结束时输出三部分：

1. **安装/写入汇总**：装了什么、跳过了什么（及原因）；
2. **待我填写清单**：所有 `{{占位符}}` 列表；
3. **验证结果**：上面清单逐项 `✅ / ⚠️(原因)`。

---

## 一句话总结

> 在这台 Mac 上把源机的终端环境与开发工具链完整复刻：zsh + Oh My Zsh（ys + git + autosuggestions）+ brew 的 fzf/fd/zoxide/eza/bat/ripgrep/syntax-highlighting/tree + tmux 裸用；开发工具链装齐 fnm/pnpm/bun/deno/go/gh/uv/pipx/ffmpeg/yt-dlp/git-lfs/python；终端用 cmux（或 Ghostty），Catppuccin 亮暗双主题、Menlo 14、Option-as-Alt、不透明背景；Node 走 fnm、包管理 pnpm；写入前备份、密钥一律占位符不写明文；最后逐项验证手感一致。

---

## Prompt 13

请以硬核拆解和普通消费者视角帮我做选购分析：按不同产品线和价位档拆开，从底层用料和核心硬件上扒清楚，多花的钱到底买到了什么（比如压缩机、电机、传感器、结构件或算法到底升级了啥），哪些是对日常体验有真实提升的硬货，哪些是纯溢价或没必要的噱头；接着列出真正决定产品好坏的核心参数和硬件配置，别堆术语，全部翻译成"这会对我日常使用产生什么具体影响"；最后直接指出这个品类常见的减配重灾区（厂家最爱在哪偷工减料）、宣传文字游戏和避坑点。

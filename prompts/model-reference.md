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

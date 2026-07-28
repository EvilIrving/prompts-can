# 展开 Codex 的 agent loop

**原文：** https://openai.com/index/unrolling-the-codex-agent-loop/  
**公司：** OpenAI  
**类型：** Engineering  
---

作者：Michael Bolin，技术员工（Member of the Technical Staff）

Codex CLI 是我们跨平台的本地软件 agent，旨在在你的机器上安全、高效地产出高质量、可靠的软件变更。自 4 月首次发布 CLI 以来，我们在如何构建世界级软件 agent 上学到了大量经验。为拆解这些洞见，这是系列文章的第一篇：我们将探索 Codex 如何工作的各个方面，以及得来不易的教训。（若想更细粒度地看 Codex CLI 如何构建，见开源仓库 https://github.com/openai/codex 。许多设计决策的更细细节记录在 GitHub issues 与 pull requests 中。）

开篇我们聚焦 **agent loop（agent 循环）**——Codex CLI 中负责编排用户、模型，以及模型为完成有意义软件工作而调用的工具之间交互的核心逻辑。我们希望本文能让你清楚看到我们的 agent（或称 “harness”）在使用 LLM 时扮演的角色。

进入正题前，快速说明术语：在 OpenAI，「Codex」涵盖一套软件 agent 产品，包括 Codex CLI、Codex Cloud 与 Codex VS Code 扩展。本文聚焦 **Codex harness**，它提供支撑所有 Codex 体验的核心 agent loop 与执行逻辑，并通过 Codex CLI 呈现。为简便起见，下文将交替使用「Codex」与「Codex CLI」。

## Agent loop

每个 AI agent 的核心都是所谓的 “agent loop”。一个简化示意如下：

一开始，agent 从用户获取输入，纳入它为模型准备的文本指令集——即 **prompt**。

下一步是通过发送指令并请求模型生成响应来查询模型，这一过程称为 **inference（推理）**。在 inference 期间，文本 prompt 先被翻译成一串 **input tokens**——索引到模型词表的整数。这些 token 随后用于采样模型，产生一串新的 **output tokens**。

Output tokens 再被翻译回文本，成为模型的响应。因为 token 是增量产生的，这一翻译可在模型运行时发生，这就是许多基于 LLM 的应用能显示流式输出的原因。实践中，inference 通常封装在对文本操作的 API 之后，抽象掉 tokenization 细节。

作为 inference 步骤的结果，模型要么 (1) 对用户原始输入产出最终响应，要么 (2) 请求 agent 应执行的 **tool call**（例如「运行 `ls` 并报告输出」）。在 (2) 的情况下，agent 执行 tool call，并把其输出追加到原始 prompt。该输出用于生成新输入以重新查询模型；agent 随后可把新信息纳入考虑再试。

这一过程重复，直到模型停止发出 tool call，转而为用户产出一条消息（在 OpenAI 模型中称为 **assistant message**）。很多时候，该消息直接回答用户原始请求，但也可能是向用户的跟进问题。

因为 agent 可以执行修改本地环境的 tool call，其「输出」不限于 assistant message。在许多情况下，软件 agent 的主要输出是它在你机器上编写或编辑的代码。尽管如此，每一轮总是以 assistant message 结束——例如「我已添加你要求的 architecture.md」——这标志着 agent loop 中的终止状态。从 agent 的视角，其工作已完成，控制权交回用户。

图中从用户输入到 agent 响应的旅程，称为一次对话的 **turn**（在 Codex 中是一个 thread）。尽管这次 conversation turn 可包含许多轮模型 inference 与 tool call 之间的迭代。每次你向已有对话发送新消息时，对话历史会作为新 turn 的 prompt 的一部分被纳入，包括先前 turn 的消息与 tool call：

这意味着随着对话增长，用于采样模型的 prompt 长度也增长。长度之所以重要，是因为每个模型都有 **context window（上下文窗口）**——一次 inference 调用可使用的最大 token 数。注意该窗口同时包括 input 与 output tokens。可以想象，agent 可能在单次 turn 中决定做上百次 tool call，潜在耗尽 context window。因此，**context window 管理**是 agent 的众多职责之一。现在，让我们深入看 Codex 如何运行 agent loop。

## 模型推理（Model inference）

Codex CLI 向 Responses API 发送 HTTP 请求以运行模型推理。我们将考察信息如何流经 Codex——它用 Responses API 驱动 agent loop。

Codex CLI 使用的 Responses API 端点可配置，因此可用于任何实现 Responses API 的端点：

- 使用 ChatGPT 登录时，Codex CLI 使用 `https://chatgpt.com/backend-api/codex/responses` 作为端点  
- 使用 API key 认证与 OpenAI 托管模型时，使用 `https://api.openai.com/v1/responses`  
- 用 `--oss` 运行 Codex CLI 以配合 ollama 0.13.4+ 或 LM Studio 0.3.39+ 使用 gpt-oss 时，默认使用本机 `http://localhost:11434/v1/responses`  
- Codex CLI 也可与 Azure 等云厂商托管的 Responses API 一起使用  

下面探索 Codex 如何为对话中的第一次 inference 调用创建 prompt。

## 构建初始 prompt

作为终端用户，你在查询 Responses API 时并不是逐字指定用于采样模型的 prompt。相反，你在查询中指定多种输入类型，由 Responses API 服务器决定如何把这些信息结构化成模型设计为可消费的 prompt。你可以把 prompt 想成「item 列表」；本节说明你的查询如何变成该列表。

在初始 prompt 中，列表中的每个 item 都关联一个 **role**。Role 表示关联内容应有多大权重，取值如下（优先级递减）：`system`、`developer`、`user`、`assistant`。

Responses API 接收带许多参数的 JSON payload。我们聚焦这三个：

- **instructions**：插入模型上下文的 system（或 developer）消息  
- **tools**：模型在生成响应时可能调用的工具列表  
- **input**：给模型的文本、图像或文件输入列表  

在 Codex 中，`instructions` 字段若指定则从 `~/.codex/config.toml` 中的 `model_instructions_file` 读取；否则使用与模型关联的 `base_instructions`。模型特定指令放在 Codex 仓库中并打包进 CLI（例如 `gpt-5.2-codex_prompt.md`）。

`tools` 字段是符合 Responses API 定义 schema 的工具定义列表。对 Codex，这包括 Codex CLI 提供的工具、Responses API 提供且应向 Codex 开放的工具，以及用户提供的工具（通常经 MCP server）：

```javascript
[
  // Codex 用于在本地派生新进程的默认 shell 工具
  {
    "type": "function",
    "name": "shell",
    "description": "Runs a shell command and returns its output...",
    "strict": false,
    "parameters": {
      "type": "object",
      "properties": {
        "command": { "type": "array", "description": "The command to execute", ...},
        "workdir": { "description": "The working directory...", ...},
        "timeout_ms": { "description": "The timeout for the command...", ...},
        ...
      },
      "required": ["command"],
    }
  },
  // Codex 内置的 plan 工具
  {
    "type": "function",
    "name": "update_plan",
    "description": "Updates the task plan...",
    "strict": false,
    "parameters": {
      "type": "object",
      "properties": { "plan":..., "explanation":...},
      "required": ["plan"]
    }
  },
  // Responses API 提供的 Web 搜索工具
  {
    "type": "web_search",
    "external_web_access": false
  },
  // 用户在 ~/.codex/config.toml 中配置的获取天气的 MCP server
  {
    "type": "function",
    "name": "mcp__weather__get-forecast",
    "description": "Get weather alerts for a US state",
    "strict": false,
    "parameters": {
      "type": "object",
      "properties": { "latitude": {...}, "longitude": {...}},
      "required": ["latitude", "longitude"]
    }
  }
]
```

最后，JSON payload 的 `input` 字段是 item 列表。Codex 在加入用户消息之前，会把下列 item 插入 `input`：

**1.** 一条 `role=developer` 的消息，描述仅适用于 `tools` 区中 Codex 提供的 `shell` 工具的沙箱。也就是说，其它工具（例如来自 MCP server 的）不由 Codex 做沙箱，需自行强制 guardrails。

该消息由模板构建，关键内容来自打包进 Codex CLI 的 Markdown 片段，例如 `workspace_write.md` 与 `on_request.md`：

```text
<permissions instructions>
- description of the sandbox explaining file permissions and network access
- instructions for when to ask the user for permissions to run a shell command
- list of folders writable by Codex, if any
</permissions instructions>
```

**2.**（可选）一条 `role=developer` 的消息，内容为用户 `config.toml` 文件中的 `developer_instructions` 值。

**3.**（可选）一条 `role=user` 的消息，内容为「user instructions」——并非来自单一文件，而是跨多个来源聚合。一般更具体的指令出现更晚：

- `$CODEX_HOME` 中 `AGENTS.override.md` 与 `AGENTS.md` 的内容  
- 受上限约束（默认 32 KiB），从 `cwd` 的 Git/项目根（若存在）一直查到 `cwd` 本身：加入任一 `AGENTS.override.md`、`AGENTS.md`，或 config.toml 中 `project_doc_fallback_filenames` 指定的任何文件名的内容  
- 若配置了任何 skills：  
  - 关于 skills 的简短前言  
  - 每个 skill 的 skill metadata  
  - 如何使用 skills 的一节  

**4.** 一条 `role=user` 的消息，描述 agent 当前运行的本地环境。它指定当前工作目录与用户 shell：

```text
<environment_context>
  <cwd>/Users/mbolin/code/codex5</cwd>
  <shell>zsh</shell>
</environment_context>
```

Codex 完成上述所有计算以初始化 `input` 后，会追加用户消息以开始对话。

前面例子聚焦每条消息的内容，但注意 `input` 的每个元素是带 `type`、`role` 与 `content` 的 JSON 对象，例如：

```json
{
  "type": "message",
  "role": "user",
  "content": [
    {
      "type": "input_text",
      "text": "Add an architecture diagram to the README.md"
    }
  ]
}
```

Codex 构建好要发给 Responses API 的完整 JSON payload 后，发起 HTTP POST 请求，并根据 `~/.codex/config.toml` 中 Responses API 端点的配置设置 `Authorization` header（若指定还会加入额外 HTTP header 与查询参数）。

当 OpenAI Responses API 服务器收到请求时，它用 JSON 按如下方式推导模型的 prompt（当然，Responses API 的自定义实现可做不同选择）：

如你所见，prompt 中前三项的顺序由服务器决定，而非客户端。不过，在这三项中，只有 system 消息的内容也由服务器控制，因为 `tools` 与 `instructions` 由客户端决定。其后是 JSON payload 中的 `input`，以完成 prompt。

有了 prompt，我们就可以采样模型了。

## 第一轮（The first turn）

对 Responses API 的这次 HTTP 请求启动 Codex 中对话的第一个 “turn”。服务器以 Server-Sent Events（SSE）流回复。每个事件的 `data` 是带 `"type"` 且以 `"response"` 开头的 JSON payload，可能类似这样（完整事件列表见我们的 API 文档）：

```text
data: {"type":"response.reasoning_summary_text.delta","delta":"ah ", ...}
data: {"type":"response.reasoning_summary_text.delta","delta":"ha!", ...}
data: {"type":"response.reasoning_summary_text.done", "item_id":...}
data: {"type":"response.output_item.added", "item":{...}}
data: {"type":"response.output_text.delta", "delta":"forty-", ...}
data: {"type":"response.output_text.delta", "delta":"two!", ...}
data: {"type":"response.completed","response":{...}}
```

Codex 消费事件流，并把它们再发布为客户端可用的内部事件对象。`response.output_text.delta` 等事件用于支持 UI 中的流式输出，而 `response.output_item.added` 等其它事件被转换成对象，追加到后续 Responses API 调用的 `input` 中。

假设对 Responses API 的第一次请求包含两个 `response.output_item.done` 事件：一个 `type=reasoning`，一个 `type=function_call`。当我们用 tool call 的响应再次查询模型时，这些事件必须出现在 JSON 的 `input` 字段中：

```javascript
[
  /* ... input 数组中原来的 5 个 item ... */
  {
    "type": "reasoning",
    "summary": [
      "type": "summary_text",
      "text": "**Adding an architecture diagram for README.md**\n\nI need to..."
    ],
    "encrypted_content": "gAAAAABpaDWNMxMeLw..."
  },
  {
    "type": "function_call",
    "name": "shell",
    "arguments": "{\"command\":\"cat README.md\",\"workdir\":\"/Users/mbolin/code/codex5\"}",
    "call_id": "call_8675309..."
  },
  {
    "type": "function_call_output",
    "call_id": "call_8675309...",
    "output": "<p align=\"center\"><code>npm i -g @openai/codex</code>..."
  }
]
```

作为后续查询的一部分用于采样模型的最终 prompt 会如下所示：

特别注意：旧 prompt 是新 prompt 的精确前缀。这是有意的——它使后续请求高效得多，因为我们能利用 **prompt caching**（提示缓存；下一节性能中讨论）。

回看 agent loop 的第一张图，我们看到 inference 与 tool calling 之间可能有许多迭代。prompt 可能持续增长，直到我们最终收到 assistant message，标志 turn 结束：

```text
data: {"type":"response.output_text.done","text": "I added a diagram to explain...", ...}
data: {"type":"response.completed","response":{...}}
```

在 Codex CLI 中，我们向用户展示 assistant message，并聚焦输入框，表示轮到用户继续对话。若用户回应，上一 turn 的 assistant message 以及用户的新消息都必须追加到 Responses API 请求的 `input` 中以启动新 turn：

```javascript
[
  /* ... 上一次 Responses API 请求中的所有 item ... */
  {
    "type": "message",
    "role": "assistant",
    "content": [
      {
        "type": "output_text",
        "text": "I added a diagram to explain the client/server architecture."
      }
    ]
  },
  {
    "type": "message",
    "role": "user",
    "content": [
      {
        "type": "input_text",
        "text": "That's not bad, but the diagram is missing the bike shed."
      }
    ]
  }
]
```

再次，因为我们在延续对话，发给 Responses API 的 `input` 长度持续增加。

下面考察这种不断增长的 prompt 对性能意味着什么。

## 性能考量

你可能在问：「等等，就对话过程中发给 Responses API 的 JSON 量而言，agent loop 难道不是平方级的吗？」你是对的。虽然 Responses API 支持可选的 `previous_response_id` 参数以缓解该问题，Codex 今天并不使用它，主要是为了保持请求完全无状态，并支持 Zero Data Retention（ZDR，零数据保留）配置。

避免 `previous_response_id` 对 Responses API 的提供方更简单，因为它确保每个请求都是 **stateless（无状态）**。这也使支持选择 ZDR 的客户变得直接，因为存储支持 `previous_response_id` 所需的数据会与 ZDR 冲突。注意 ZDR 客户并不牺牲从先前 turn 的专有 reasoning 消息中获益的能力，因为关联的 `encrypted_content` 可在服务器上解密。（OpenAI 会持久化 ZDR 客户的解密密钥，但不持久化其数据。）相关 Codex 改动见 PR #642 与 #1641。

一般而言，采样模型的成本主导网络流量成本，因此采样是我们效率工作的主要目标。这就是为什么 **prompt caching** 如此重要：它让我们能复用先前 inference 调用的计算。当获得 cache hits 时，采样模型是线性而非平方的。我们的 prompt caching 文档有更详细说明：

> Cache hits 仅对 prompt 内精确前缀匹配可能。为获得缓存收益，把指令与示例等静态内容放在 prompt 开头，把用户特定信息等可变内容放在末尾。这也适用于图像与工具，它们在请求间必须相同。

带着这一点，考虑在 Codex 中哪些操作可能导致 “cache miss”：

- 在对话中途改变模型可用的 `tools`  
- 改变 Responses API 请求目标的 `model`（实践中这会改变原始 prompt 中的第三项，因为它包含模型特定指令）  
- 改变沙箱配置、approval 模式或当前工作目录  

Codex 团队在引入可能损害 prompt caching 的新 CLI 功能时必须谨慎。例如，我们最初对 MCP 工具的支持引入了一个 bug：未能以一致顺序枚举工具，导致 cache miss。注意 MCP 工具可能特别棘手，因为 MCP server 可通过 `notifications/tools/list_changed` 通知动态改变其提供的工具列表。在长对话中途响应该通知可能导致昂贵的 cache miss。

可能时，我们通过向 `input` 追加新消息来反映变更，而非修改更早的消息，以处理对话中途的配置变更：

- 若沙箱配置或 approval 模式改变，我们插入一条与原始 `<permissions instructions>` item 相同格式的新 `role=developer` 消息。  
- 若当前工作目录改变，我们插入一条与原始 `<environment_context>` 相同格式的新 `role=user` 消息。  

我们为性能竭尽全力确保 cache hits。还有另一关键资源要管理：**context window**。

我们避免耗尽 context window 的一般策略是：一旦 token 数超过某阈值，就 **compact（压缩）** 对话。具体而言，我们用一个更小、能代表对话的新 item 列表替换 `input`，使 agent 能带着对迄今发生之事的理解继续。早期的 compaction 实现要求用户手动调用 `/compact` 命令，它会用现有对话加上用于摘要的自定义指令查询 Responses API。Codex 用包含摘要的结果 assistant message 作为后续 conversation turn 的新 `input`。

此后，Responses API 演进到支持特殊的 `/responses/compact` 端点，更高效地执行 compaction。它返回一个 item 列表，可用来替代先前的 `input` 继续对话，同时释放 context window。该列表包含特殊的 `type=compaction` item，带有不透明的 `encrypted_content`，保留模型对原始对话的潜在理解。现在，当超过 `auto_compact_limit` 时，Codex 自动使用该端点压缩对话。

## 下期预告

我们介绍了 Codex agent loop，并走过 Codex 在查询模型时如何构建与管理上下文。沿途我们强调了任何在 Responses API 上构建 agent loop 的人都适用的实践考量与最佳实践。

虽然 agent loop 为 Codex 提供基础，这只是开始。后续文章中，我们将深入 CLI 架构、探索 tool use 如何实现，并更仔细地看 Codex 的沙箱模型。

## 致谢

特别感谢构建 Codex CLI 的整个团队。

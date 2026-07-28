# 解锁 Codex harness：我们如何构建 App Server

**原文：** https://openai.com/index/unlocking-the-codex-harness/
**公司：** OpenAI
**类型：** Engineering
---

作者：Celia Chen，技术员工

OpenAI 的编码 agent Codex 存在于多种界面：Web 应用、CLI、IDE 扩展，以及新的 Codex macOS 应用。底层它们都由同一 Codex harness 驱动——支撑所有 Codex 体验的 agent 循环与逻辑。它们之间的关键链接？Codex App Server：一种对客户端友好的双向 JSON-RPC API。

本文将介绍 Codex App Server；分享我们迄今关于如何把 Codex 能力带入你的产品、帮助用户增强工作流的最佳实践。我们将涵盖 App Server 的架构与协议、它如何与不同 Codex 界面集成，以及如何利用 Codex 的提示——无论你想把 Codex 变成代码审查者、SRE agent，还是编码助手。

## App Server 的起源

在深入架构之前，了解 App Server 的背景会有帮助。最初，App Server 是在各产品间复用 Codex harness 的务实方式，逐渐演变成我们的标准协议。

Codex CLI 起初是 TUI（终端用户界面），即通过终端访问 Codex。当我们构建 VS Code 扩展（一种更 IDE 友好的与 Codex agent 交互方式）时，需要用同一 harness 从 IDE UI 驱动同一 agent 循环，而不必重新实现。这意味着支持超越请求/响应的丰富交互模式，例如探索工作区、在 agent 推理时流式进度，以及发出 diff。我们先尝试把 Codex 暴露为 MCP server，但以对 VS Code 有意义的方式维护 MCP 语义很困难。于是我们引入镜像 TUI 循环的 JSON-RPC 协议，这成为 App Server 的非官方第一版。当时我们并未预期其他客户端会依赖 App Server，因此它不是作为稳定 API 设计的。

随后几个月随着 Codex 采用增长，内部团队与外部伙伴希望能在自己的产品中嵌入同一 harness，以加速用户的软件开发工作流。例如 JetBrains 与 Xcode 想要 IDE 级 agent 体验，而 Codex 桌面应用需要并行编排许多 Codex agent。这些需求推动我们设计一个平台面，使我们的产品与伙伴集成都能随时间安全依赖。它需要易于集成且向后兼容，意味着我们可以演进协议而不破坏现有客户端。

接下来，我们说明如何设计架构与协议，使不同客户端能使用同一 harness。

## Codex harness 内部

首先放大看 Codex harness 内部有什么，以及 Codex App Server 如何将其暴露给客户端。在上一篇 Codex 博客中，我们拆解了编排用户、模型与工具之间交互的核心 agent 循环。这是 Codex harness 的核心逻辑，但完整 agent 体验还有更多：

1. **线程生命周期与持久化。** 线程是用户与 agent 之间的 Codex 对话。Codex 创建、恢复、fork 与归档线程，并持久化事件历史，使客户端能重连并渲染一致时间线。

2. **配置与认证。** Codex 加载配置、管理默认值，并运行如「用 ChatGPT 登录」等认证流，包括凭据状态。

3. **工具执行与扩展。** Codex 在沙箱中执行 shell/文件工具，并接入 MCP server 与 skills 等集成，使它们能在一致的策略模型下参与 agent 循环。

我们在此提到的全部 agent 逻辑，包括核心 agent 循环，都住在 Codex CLI 代码库中称为「Codex core」的部分。Codex core 既是所有 agent 代码所在的库，也是可被拉起以运行 agent 循环并管理一个 Codex 线程（对话）持久化的运行时。

要有用，Codex harness 需要可被客户端访问。这正是 App Server 的作用。

App Server 既是客户端与服务器之间的 JSON-RPC 协议，也是托管 Codex core 线程的长生命周期进程。从架构图可见，App Server 进程有四个主要组件：stdio reader、Codex message processor、thread manager，以及 core threads。thread manager 为每个线程拉起一个 core session，Codex message processor 再直接与每个 core session 通信，以提交客户端请求并接收更新。

一个客户端请求可产生许多事件更新，这些细粒度事件使我们能在 App Server 之上构建丰富 UI。此外，stdio reader 与 Codex message processor 作为客户端与 Codex core 线程之间的翻译层。它们把客户端 JSON-RPC 请求翻译成 Codex core 操作，监听 Codex core 的内部事件流，再把那些底层事件变换成一小套稳定、对 UI 就绪的 JSON-RPC 通知。

客户端与 App Server 之间的 JSON-RPC 协议是完全双向的。典型线程有一个客户端请求与许多服务器通知。此外，当 agent 需要输入（如审批）时，服务器可发起请求，并暂停该轮直到客户端响应。

## 对话原语

接下来我们拆解对话原语——App Server 协议的构建块。为 agent 循环设计 API 很棘手，因为用户/agent 交互不是简单的请求/响应。一个用户请求会展开成客户端需要忠实表示的结构化动作序列：用户输入、agent 的增量进度、途中产生的产物（例如 diff）。为使该交互流易于集成并在各 UI 间稳健，我们落地了三种有清晰边界与生命周期的核心原语：

### 1. Item（条目）

Item 是 Codex 中输入/输出的原子单位。Item 有类型（例如用户消息、agent 消息、工具执行、审批请求、diff），且各自有显式生命周期：

- `item/started`：条目开始时
- 可选的 `item/*/delta` 事件：内容流式进入时（对流式条目类型）
- `item/completed`：条目以终端 payload 最终完成时

该生命周期让客户端在 `started` 时立即开始渲染，在 `delta` 上流式增量更新，在 `completed` 上最终定稿。

### 2. Turn（轮次）

Turn 是由用户输入发起的一单位 agent 工作。它在客户端提交输入时开始（例如「跑测试并总结失败」），在 agent 为该输入完成产出输出时结束。一个 turn 包含一序列 item，表示途中产生的中间步骤与输出。

### 3. Thread（线程）

Thread 是用户与 agent 之间进行中 Codex 会话的持久容器。它包含多个 turn。线程可被创建、恢复、fork 与归档。线程历史被持久化，使客户端能重连并渲染一致时间线。

下面看一个客户端与 agent 之间的简化对话，对话由这些原语表示：

在对话开始时，客户端与服务器需要建立 `initialize` 握手。客户端必须在任何其他方法之前发送一次 `initialize` 请求，服务器用响应确认。这给服务器机会宣告能力，并让双方在真正工作开始前就协议版本、功能开关与默认值达成一致。以下是 OpenAI VS Code 扩展的示例 payload：

```json
{
  "method": "initialize",
  "id": 0,
  "params": {
    "clientInfo": {
      "name": "codex_vscode",
      "title": "Codex VS Code Extension",
      "version": "0.1.0"
    }
  }
}
```

服务器返回类似：

```json
{
  "id": 0,
  "result": {
    "userAgent": "codex_vscode/0.94.0-alpha.7 (Mac OS 26.2.0; arm64) vscode/2.4.22 (codex_vscode; 0.1.0)"
  }
}
```

当客户端发起新请求时，它会先创建线程再创建 turn。服务器会发回进度通知（`thread/started` 与 `turn/started`）。它也会把注册为 item 的输入发回，例如此处的用户消息。

工具调用也作为 item 发回客户端。此外，服务器可能在运行动作前向客户端请求审批，通过发送服务器请求。审批会暂停 turn，直到客户端回复「allow」或「deny」。这就是 VS Code 扩展中审批流的样子。

最后，服务器发送 agent 消息，然后以 `turn/completed` 结束该 turn。agent 消息的 delta 事件流式回传消息片段，直到消息以 `item/completed` 最终定稿。

图中的消息为可读性做了简化。若想看完整 turn 的 JSON，可从 Codex CLI 仓库运行测试客户端：

```bash
codex debug app-server send-message-v2 "run tests and summarize failures"
```

## 与客户端集成

现在看不同客户端界面如何通过 App Server 嵌入 Codex。我们覆盖三种模式：本地应用与 IDE、Codex Web 运行时，以及 TUI。

三者共同的传输是 JSON-RPC over stdio（JSONL）。JSON-RPC 使你能用所选语言构建客户端绑定变得直接。Codex 界面与伙伴集成已用包括 Go、Python、TypeScript、Swift 与 Kotlin 在内的语言实现了 App Server 客户端。对 TypeScript，你可直接从 Rust 协议生成定义：

```bash
codex app-server generate-ts
```

对其他语言，可生成 JSON Schema 包并喂给偏好的代码生成器：

```bash
codex app-server generate-json-schema
```

### 本地应用与 IDE

本地客户端通常捆绑或获取平台特定的 App Server 二进制，将其作为长运行子进程启动，并保持双向 stdio 通道用于 JSON-RPC。例如在我们的 VS Code 扩展与 Desktop App 中，发布产物包含平台特定的 Codex 二进制，并钉在已测试版本上，使客户端始终运行我们验证过的确切位。

并非每个集成都能频繁发布客户端更新。一些伙伴如 Xcode 通过保持客户端稳定、允许在需要时指向更新的 App Server 二进制来解耦发布周期。这样他们可以采用服务端改进（例如 Codex core 中更好的 auto-compaction，或新支持的配置键）并推出 bug 修复，而无需等待客户端发布。App Server 的 JSON-RPC 面设计为向后兼容，因此旧客户端可安全与新服务器对话。

### Codex Web

Codex Web 使用 Codex harness，但在容器环境中运行。worker 用检出的工作区供应容器，在其中启动 App Server 二进制，并维持长生命周期的 JSON-RPC over stdio 通道。Web 应用（运行在用户浏览器标签页）通过 HTTP 与 SSE 与 Codex 后端对话，流式传输 worker 产生的任务事件。这使浏览器侧 UI 保持轻量，同时仍给我们跨桌面与 Web 一致的运行时。

因为 Web 会话是短暂的（标签关闭、网络断开），Web 应用不能成为长运行任务的真相源。把状态与进度保存在服务器意味着即使标签消失工作仍继续。流式协议与已保存的线程会话使新会话易于重连、从离开处继续，并在无需在客户端重建状态的情况下追上进度。

### TUI / Codex CLI

历史上，TUI 是「原生」客户端：与 agent 循环在同一进程中运行，直接与 Rust core 类型对话，而非 app-server 协议。这使早期迭代很快，但也使 TUI 成为特例界面。

现在有了 App Server，我们计划将 TUI 重构为使用它，使其行为像任何其他客户端：启动 App Server 子进程，通过 stdio 说 JSON-RPC，渲染相同的流式事件与审批。这解锁了 TUI 可连接到远程机器上运行的 Codex 服务器的工作流——让 agent 靠近算力，即使笔记本休眠或断开仍继续工作，同时仍在本地交付实时更新与控制。

## 选择正确的协议

Codex App Server 将是我们未来维护的一等集成方法，但也有功能更有限的其他方法。默认我们建议客户端用 Codex App Server 集成 Codex，但值得审视不同集成方法及其利弊。以下是驱动 Codex 最常见的方式，以及各自何时合适。

### JSON-RPC 协议

#### 作为 MCP server 的 Codex

运行 `codex mcp-server` 并从任何支持 stdio server 的 MCP 客户端连接（例如 OpenAI Agents SDK）。若你已有基于 MCP 的工作流，并希望把 Codex 作为可调用工具调用，这是不错的契合。缺点是你只得到 MCP 暴露的内容，因此依赖更丰富会话语义的 Codex 特定交互（例如 diff 更新）可能无法干净地映射到 MCP 端点。

#### 跨提供商 agent harness 协议

一些生态提供可针对多个模型提供商与运行时的可移植接口。若你想用一个抽象协调多个 agent，这可能合适。权衡是这些协议往往收敛到能力的公共子集，使更丰富交互更难表示——尤其当提供商特定的工具与会话语义很重要时。该空间演进很快，我们预期随着我们搞清表示真实世界 agent 工作流的最佳原语，会有更多共同标准出现（skills 是很好的例子）。

#### Codex App Server

当你希望完整 Codex harness 以稳定、UI 友好的事件流暴露时，选择 App Server。你同时得到 agent 循环的完整功能，以及其他支持特性如用 ChatGPT 登录、模型发现与配置管理。主要成本是集成工作，因为需要用你的语言构建客户端侧 JSON-RPC 绑定。但在实践中，若你喂给 Codex JSON schema 与文档，Codex 能承担大量繁重工作。我们合作过的许多团队用 Codex 很快就做出可工作的集成。

### 嵌入 Codex 的其他方式

#### Codex Exec

轻量、可脚本化的 CLI 模式，用于一次性任务与 CI 运行。适合自动化与流水线：你想用单条命令非交互跑到完成、为日志流式结构化输出，并以清晰的成功或失败信号退出。

#### Codex SDK

用于从你自己的应用内程序化控制本地 Codex agent 的 TypeScript 库。当你想要用于服务端工具与工作流的原生库接口、而不构建单独的 JSON-RPC 客户端时最合适。由于它比 App Server 更早发布，目前支持更少语言与更小表面。若有开发者兴趣，我们可能添加包装 App Server 协议的额外 SDK，使团队无需手写 JSON-RPC 绑定即可覆盖更多 harness 表面。

## 继续推进

本文分享了我们如何着手设计与 agent 交互的新标准，以及如何把 Codex harness 变成稳定、对客户端友好的协议。我们覆盖了 App Server 如何暴露 Codex core、让客户端驱动完整 agent 循环，并为一大批界面供电——包括 TUI、本地 IDE 集成与 Web 运行时。

若这激发了把 Codex 集成进你自己工作流的想法，值得试一下 App Server。全部源码在 Codex CLI 开源仓库中。欢迎分享反馈与功能请求。我们很高兴听到你的声音，并持续让 agent 对每个人更易用。

## 致谢

特别感谢 Michael Bolin、Owen Lin、Eric Traut 与 Rasmus Rygaard 对本帖的贡献，以及整个参与 App Server 的 Codex 团队。

## 脚注

1. 我们使用「JSON-RPC lite」变体：保留请求/响应/通知形状，但省略 `"jsonrpc": "2.0"` 头，并以 stdio 上的 JSONL 成帧，而非严格 JSON-RPC 2.0。

2. 「stdio」指容器内 app-server 的 stdin/stdout。在托管设置中，这些流常通过持久网络连接（例如类 WebSocket）隧道到容器运行时——因此行为像 stdio，即使不是字面本地管道。

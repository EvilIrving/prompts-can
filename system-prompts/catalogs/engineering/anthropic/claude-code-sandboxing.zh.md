# 用沙箱让 Claude Code 更安全、更自主

**原文：** https://www.anthropic.com/engineering/claude-code-sandboxing  
**公司：** Anthropic  
**类型：** Engineering  
---

Claude Code 的新沙箱（sandboxing）能力——包括 bash 工具与网页版 Claude Code——通过文件系统隔离与网络隔离两条边界，减少权限确认提示，并提升用户安全。

在 Claude Code 中，Claude 与你一起编写、测试与调试代码：浏览代码库、编辑多个文件、运行命令验证结果。给 Claude 这么多代码库与文件访问权会带来风险，尤其在 prompt injection（提示注入）场景下。

为缓解这些问题，我们在 Claude Code 中基于沙箱引入了两项新功能，目标是：给开发者更安全的工作环境，同时让 Claude 更自主、更少权限弹窗。内部使用中，我们发现沙箱能把权限提示安全地减少约 **84%**。通过预先划定 Claude 可自由工作的边界，它们同时提升了安全性与自主性。

## 在 Claude Code 上保障用户安全

Claude Code 采用基于权限的模型：默认只读，在修改或运行任何命令前会请求许可。有一些例外：我们会自动允许 `echo`、`cat` 等安全命令，但多数操作仍需明确批准。

不断点「批准」会拖慢开发节奏，并导致「审批疲劳」（approval fatigue）——用户可能不再仔细看自己批准了什么，反而更不安全。

为此，我们为 Claude Code 上线了沙箱能力。

## 沙箱：更安全、更自主的方式

沙箱预先划定边界，Claude 在边界内可以更自由地工作，而不是每个动作都要问一次。启用沙箱后，权限提示大幅减少，安全性反而提高。

我们的沙箱建立在操作系统级能力之上，形成两条边界：

- **文件系统隔离（filesystem isolation）**：确保 Claude 只能访问或修改特定目录。这对防止被 prompt 注入的 Claude 修改敏感系统文件尤其重要。
- **网络隔离（network isolation）**：确保 Claude 只能连接已批准的服务器。这能防止被注入的 Claude 外泄敏感信息或下载恶意软件。

有效的沙箱必须同时具备文件系统与网络隔离。没有网络隔离，被攻陷的 agent 可能把 SSH 密钥等敏感文件外传；没有文件系统隔离，被攻陷的 agent 可能轻松逃出沙箱并获得网络访问。正是二者并用，我们才能为 Claude Code 用户提供更安全、更快的 agent 体验。

## Claude Code 中的两项新沙箱功能

### 沙箱化 bash 工具：无需权限提示的安全 bash 执行

我们推出了新的 **sandbox runtime**（研究预览 / beta）：你可以精确定义 agent 可访问的目录与网络主机，而无需拉起并管理容器。它可用于沙箱任意进程、agent 与 MCP server，并以开源研究预览形式提供。

在 Claude Code 中，我们用该 runtime 沙箱 bash 工具，使 Claude 只能在你设定的限制内运行命令。在安全沙箱内，Claude 可以更自主、更安全地执行命令，而无需权限提示。若 Claude 试图访问沙箱外资源，你会立即收到通知，并可选择是否放行。

我们基于 Linux bubblewrap 与 macOS seatbelt 等操作系统原语，在 OS 层强制这些限制。它们不仅覆盖 Claude Code 的直接交互，也覆盖命令派生的任何脚本、程序或子进程。如上文所述，该沙箱同时强制：

- **文件系统隔离**：允许对当前工作目录读写，但阻止修改目录外的任何文件。
- **网络隔离**：仅允许通过连接到沙箱外代理服务器的 unix domain socket 访问互联网。该代理强制限制进程可连接的域名，并对新请求域名做用户确认。若需要更高安全性，还可自定义代理，对出站流量强制任意规则。

两个组件都可配置：你可以轻松允许或禁止特定文件路径或域名。

Claude Code 的沙箱架构通过文件系统与网络控制隔离代码执行：自动允许安全操作、阻止恶意操作，仅在必要时请求权限。即使 prompt injection 成功，也会被完全隔离，无法影响整体用户安全。被攻陷的 Claude Code 无法窃取你的 SSH 密钥，也无法向攻击者服务器回连。

开始使用：在 Claude Code 中运行 `/sandbox`，并查阅我们安全模型的更多技术细节。

为方便其他团队构建更安全的 agent，我们已开源该能力。我们相信，其它人应考虑在自己的 agent 中采用这项技术，以提升安全姿态。

### 网页版 Claude Code：在云端安全运行

今天我们也发布了 **Claude Code on the web**，让用户在云端隔离沙箱中运行 Claude Code。每个会话在隔离沙箱中执行，对该服务器有完整访问权，同时保持安全。我们设计该沙箱，确保敏感凭证（如 git 凭证或签名密钥）**从不**进入与 Claude Code 同一沙箱。这样，即使沙箱内代码被攻陷，用户也能免受进一步伤害。

网页版 Claude Code 使用自定义代理服务，透明处理所有 git 交互。沙箱内的 git 客户端用自定义的、作用域受限的凭证向该服务认证。代理校验该凭证与 git 交互内容（例如确保只推送到配置的分支），再附上正确的认证 token 后发往 GitHub。

Claude Code 的 Git 集成通过安全代理路由命令：校验认证 token、分支名与仓库目标——既允许安全的版本控制工作流，又防止未授权推送。

## 开始使用

新的沙箱化 bash 工具与网页版 Claude Code，为使用 Claude 做工程工作的开发者在安全与效率上带来实质提升。

开始方式：

1. 在 Claude 中运行 `/sandbox`，并查看文档了解如何配置沙箱。
2. 前往 [claude.com/code](https://claude.com/code) 体验网页版 Claude Code。
3. 若你在构建自己的 agent，查看我们开源的沙箱代码，并考虑集成到你的工作中。我们期待看到你的成果。

关于网页版 Claude Code 的更多信息，见我们的发布博客。

## 致谢

本文由 David Dworken 与 Oliver Weller-Davies 撰写，Meaghan Choi、Catherine Wu、Molly Vorwerck、Alex Isken、Kier Bradwell 与 Kevin Garcia 亦有贡献。

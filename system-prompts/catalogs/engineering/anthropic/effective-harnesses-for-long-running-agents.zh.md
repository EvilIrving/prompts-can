# 长时运行 Agent 的有效 Harness（Effective harnesses for long-running agents）

**原文：** https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
**公司：** Anthropic
**类型：** Engineering
---

Agent 在跨多个上下文窗口工作时仍面临挑战。我们从人类工程师那里获得灵感，为长时运行 agent 打造更有效的 harness。

随着 AI agent 能力增强，开发者越来越多地要求它们承担跨越数小时甚至数天的复杂任务。但让 agent 在多个上下文窗口间持续推进，仍是开放问题。

长时运行 agent 的核心挑战是：它们必须在离散会话中工作，而每个新会话开始时对之前发生的事毫无记忆。想象一个由轮班工程师组成的软件项目，每位新工程师到岗时都不记得上一班发生了什么。因为上下文窗口有限，且多数复杂项目无法在单个窗口内完成，agent 需要一种方式弥合编码会话之间的鸿沟。

我们开发了双重方案，使 Claude Agent SDK 能在多个上下文窗口间有效工作：在首次运行时搭建环境的 **initializer agent（初始化 agent）**，以及在每个会话中负责任增量进展、同时为下一会话留下清晰产物的 **coding agent（编码 agent）**。代码示例见配套 quickstart。

## 长时运行 agent 问题

Claude Agent SDK 是强大的通用 agent harness，擅长编码，也擅长需要模型用工具收集上下文、规划与执行的其他任务。它具备上下文管理能力（如 compaction），使 agent 能在任务上工作而不耗尽上下文窗口。理论上，有了这套设置，agent 应能任意长时间持续做有用工作。

但仅有 compaction 不够。开箱即用，即便是 Opus 4.5 这样的前沿编码模型，在 Claude Agent SDK 上跨多个上下文窗口循环运行，若只给「build a clone of claude.ai」这类高层 prompt，也做不出生产级 web app。

Claude 的失败表现为两种模式。第一，agent 倾向一次做太多——本质上试图 one-shot 整个应用。这常导致模型在实现中途耗尽上下文，留给下一会话半成品且无文档的功能。下一 agent 只能猜测发生了什么，并花大量时间让基础 app 重新跑起来。即便有 compaction，传给下一 agent 的指令也并非总是足够清晰。

第二种失败模式常出现在项目后期。一些功能已经建好后，后续 agent 实例环顾四周，看到已有进展，就宣布任务完成。

这把问题拆成两部分。第一，需要搭建初始环境，为给定 prompt 所需的全部功能打基础，让 agent 能逐步、按功能推进。第二，应提示每个 agent 朝目标做增量进展，同时在会话结束时把环境留在干净状态。所谓「干净状态」，指适合合并进 main 分支的代码：没有重大 bug，代码有序且文档良好，总体上开发者可轻松开始新功能，而无需先清理无关烂摊子。

内部实验中，我们用两部分方案应对：

- **Initializer agent：** 第一个 agent 会话使用专门 prompt，要求模型搭建初始环境：`init.sh` 脚本、记录 agents 做了什么的 `claude-progress.txt` 文件，以及展示添加了哪些文件的初始 git commit。
- **Coding agent：** 每个后续会话要求模型做增量进展，然后留下结构化更新。[^1]

关键洞见是：找到让 agent 在全新上下文窗口中快速理解工作状态的方式，这靠 `claude-progress.txt` 文件与 git 历史共同完成。灵感来自高效软件工程师每天在做的事。

## 环境管理

在更新后的 Claude 4 prompting guide 中，我们分享了多上下文窗口工作流的一些最佳实践，包括 harness 结构：「为第一个上下文窗口使用不同的 prompt」。这个「不同的 prompt」要求 initializer agent 搭建环境，填入未来 coding agent 有效工作所需的全部上下文。这里我们深入说明此类环境的一些关键组件。

### 功能列表（Feature list）

为解决 agent one-shot 整个 app 或过早认为项目完成的问题，我们提示 initializer agent 写一份全面的功能需求文件，扩展用户的初始 prompt。在 claude.ai clone 示例中，这意味着 200 多项功能，例如「用户可打开新聊天、输入查询、按回车，并看到 AI 回复」。这些功能最初全部标记为 “failing”，以便后续 coding agent 对完整功能有清晰轮廓。

```json
{
  "category": "functional",
  "description": "New chat button creates a fresh conversation",
  "steps": [
    "Navigate to main interface",
    "Click the 'New Chat' button",
    "Verify a new conversation is created",
    "Check that chat area shows welcome state",
    "Verify conversation appears in sidebar"
  ],
  "passes": false
}
```

我们提示 coding agent 仅通过更改 `passes` 字段的状态来编辑该文件，并用强硬措辞，例如：「删除或编辑测试是不可接受的，因为这可能导致缺失或有 bug 的功能。」经实验，我们采用 JSON，因为模型相比 Markdown 文件更不容易不当修改或覆盖 JSON 文件。

### 增量进展

有了初始环境脚手架，coding agent 的下一迭代被要求一次只做一个功能。这种增量做法对解决 agent 一次做太多的倾向至关重要。

在增量工作之后，模型在代码变更后仍须把环境留在干净状态。实验中我们发现，引出该行为的最佳方式是：要求模型用描述性 commit message 把进展 commit 到 git，并在 progress 文件中写进展摘要。这让模型能用 git 回退糟糕的代码变更，并恢复代码库的可工作状态。

这些做法也提升了效率，因为消除了 agent 必须猜测发生了什么、并花时间让基础 app 重新跑起来的需要。

### 测试

我们观察到的最后一个主要失败模式是：Claude 倾向在未经适当测试的情况下把功能标为完成。若无显式提示，Claude 会做代码变更，甚至用单元测试或对开发服务器的 `curl` 做测试，但未能识别功能端到端并不工作。

在构建 web app 的场景中，一旦显式提示使用浏览器自动化工具、并像人类用户一样做全部测试，Claude 在端到端验证功能上大多表现良好。

Claude 通过 Puppeteer MCP server 在测试 claude.ai clone 时截取的屏幕截图。

向 Claude 提供这类测试工具显著提升了表现，因为 agent 能识别并修复仅从代码看不明显的 bug。

仍有一些问题，例如 Claude 视觉与浏览器自动化工具的局限，使识别每类 bug 都变难。例如，Claude 无法通过 Puppeteer MCP 看到浏览器原生 alert 模态框，依赖这些模态框的功能因此往往 bug 更多。

### 进入状态

有了以上一切，每个 coding agent 都被提示先跑一系列步骤以「找准方位」，有些很基础但仍有帮助：

1. 运行 `pwd` 查看工作目录。你只能编辑该目录中的文件。
2. 阅读 git 日志与 progress 文件，了解最近做了什么。
3. 阅读功能列表文件，选择尚未完成的最高优先级功能来做。

该做法为 Claude 在每个会话节省 token，因为它不必琢磨如何测试代码。也有助于要求 initializer agent 写一个可启动开发服务器的 `init.sh` 脚本，并在实现新功能前先跑一遍基础端到端测试。

在 claude.ai clone 案例中，这意味着 agent 总是先启动本地开发服务器，并用 Puppeteer MCP 开始新聊天、发消息、收回复。这确保 Claude 能快速识别 app 是否被留在损坏状态，并立即修复既有 bug。若 agent 反而直接实现新功能，往往会让问题更糟。

有了这些，典型会话会以下列 assistant 消息开场：

```
[Assistant] I'll start by getting my bearings and understanding the current state of the project.
[Tool Use] <bash - pwd>
[Tool Use] <read - claude-progress.txt>
[Tool Use] <read - feature_list.json>
[Assistant] Let me check the git log to see recent work.
[Tool Use] <bash - git log --oneline -20>
[Assistant] Now let me check if there's an init.sh script to restart the servers.
<Starts the development server>
[Assistant] Excellent! Now let me navigate to the application and verify that some fundamental features are still working.
<Tests basic functionality>
[Assistant] Based on my verification testing, I can see that the fundamental functionality is working well. The core chat features, theme switching, conversation loading, and error handling are all functioning correctly. Now let me review the tests.json file more comprehensively to understand what needs to be implemented next.
<Starts work on a new feature>
```

## Agent 失败模式与解决方案

| 问题 | Initializer Agent 行为 | Coding Agent 行为 |
|------|------------------------|-------------------|
| Claude 过早宣布整个项目胜利 | 搭建功能列表文件：基于输入规格，建立带端到端功能描述列表的结构化 JSON 文件 | 会话开始时阅读功能列表文件。选择单个功能开始工作 |
| Claude 把环境留在有 bug 或进展未文档化的状态 | 写入初始 git repo 与 progress notes 文件 | 会话开始时阅读 progress notes 与 git commit 日志，并在开发服务器上跑基础测试以捕获未文档化 bug。会话结束时写 git commit 与 progress 更新 |
| Claude 过早把功能标为完成 | 搭建功能列表文件 | 自行验证所有功能。仅在仔细测试后才把功能标为 “passing” |
| Claude 要花时间弄清如何运行 app | 编写可启动开发服务器的 `init.sh` 脚本 | 会话开始时阅读 `init.sh` |

总结长时运行 AI agent 中四种常见失败模式与解决方案。

## 未来工作

本研究展示了长时运行 agent harness 中的一套可能方案，使模型能在多个上下文窗口间做增量进展。但仍有开放问题。

最显著的是：单一通用 coding agent 是否在跨上下文场景表现最佳，还是通过 multi-agent 架构能获得更好表现，仍不清楚。专门化 agent——如 testing agent、quality assurance agent 或 code cleanup agent——在软件开发生命周期的子任务上可能做得更好，这似乎合理。

此外，该 demo 针对全栈 web app 开发优化。未来方向是把这些发现推广到其他领域。很可能部分或全部经验可应用于科学或金融建模等领域所需的长时 agent 任务。

## 致谢

作者 Justin Young。特别感谢 David Hershey、Prithvi Rajasakeran、Jeremy Hadfield、Naia Bouscal、Michael Tingley、Jesse Mu、Jake Eaton、Marius Buleandara、Maggie Vo、Pedram Navid、Nadine Yasser 与 Alex Notov 的贡献。

本工作反映了 Anthropic 多个团队的集体努力，使 Claude 能安全地做长时程自主软件工程，尤其是 code RL 与 Claude Code 团队。有兴趣贡献的候选人欢迎申请 anthropic.com/careers。

---

[^1]: 此处我们称之为不同 agent，仅因为它们有不同的初始用户 prompt。系统 prompt、工具集与整体 agent harness 在其他方面相同。

# Claude Code 最佳实践

**原文：** https://www.anthropic.com/engineering/claude-code-best-practices
**公司：** Anthropic
**类型：** Engineering
---

Claude Code 是一个 agentic 编码环境。与回答问题后等待的聊天机器人不同，Claude Code 可以读取你的文件、运行命令、做修改，并在你观看、重定向或完全走开时自主推进问题。这改变了你的工作方式。你不再自己写代码再让 Claude 审阅，而是描述想要什么，Claude 弄清如何构建。Claude 探索、规划并实现。但这种自主仍有学习曲线。Claude 在你需要理解的某些约束内工作。本指南覆盖已在 Anthropic 内部团队以及跨各种代码库、语言与环境使用 Claude Code 的工程师中证明有效的模式。关于 agentic 循环底层如何工作，参见 How Claude Code works。多数最佳实践基于一个约束：**Claude 的上下文窗口填得很快，且随其填满性能会下降。**

Claude 的上下文窗口容纳你的整个对话，包括每条消息、Claude 读的每个文件，以及每个命令输出。然而，这可能很快填满。单次调试会话或代码库探索可能生成并消耗数万 token。这很重要，因为 LLM 性能随上下文填满而下降。当上下文窗口接近满时，Claude 可能开始「忘记」更早的指令或犯更多错。上下文窗口是最需要管理的资源。要看会话在实践中如何填满，可观看启动时加载什么、每次文件读取成本多少的交互式 walkthrough。用自定义 status line 持续跟踪上下文使用，并参见 Reduce token usage 了解降低 token 使用的策略。

## 给 Claude 一种验证其工作的方式

给 Claude 一个它可以运行的检查：测试、构建、可对比的截图。这是「你盯着的会话」与「你可以走开的会话」之间的差别。

Claude 在工作看起来完成时停止。若没有可运行的检查，「看起来完成」是唯一可用信号，你就成为验证循环：每个错误都等你发现。给 Claude 产出通过或失败的东西，循环就能自行关闭。Claude 做工作、跑检查、读结果，并迭代直到检查通过。

检查可以是任何在对话中返回 Claude 可读信号的东西：测试套件、构建退出码、linter、把输出与 fixture 做 diff 的脚本，或与设计对比的浏览器截图。

| 策略 | 之前 | 之后 |
|------|------|------|
| 提供验证标准 | 「实现一个验证邮箱地址的函数」 | 「写一个 validateEmail 函数。示例测试用例：user@example.com 为 true，invalid 为 false，user@.com 为 false。实现后运行测试」 |
| 视觉验证 UI 变更 | 「让仪表盘好看一点」 | 「[粘贴截图] 实现这个设计。对结果截图并与原图对比。列出差异并修复」 |
| 处理根因，而非症状 | 「构建失败了」 | 「构建因该错误失败：[粘贴错误]。修复它并验证构建成功。处理根因，不要压制错误」 |

一旦检查存在，决定它以多硬的方式门控停止：

- **在一条 prompt 中：** 要求 Claude 在同一消息中运行检查并迭代，如上表。
- **跨会话：** 把检查设为 `/goal` 条件。独立评估器在每轮后重新检查，Claude 持续工作直到成立。
- **作为确定性门：** Stop hook 把你的检查作为脚本运行，并阻塞该轮结束直到通过。Claude Code 在连续 8 次阻塞后会覆盖 hook 并结束该轮。
- **由第二意见：** 验证子 agent 或检查自身发现的动态工作流让新鲜模型尝试反驳结果，这样做工作的 agent 不是打分的那个。

每一步用 setup 换注意力。prompt 版本今天对任何任务都有效。`/goal` 与 Stop hook 版本让无人值守运行在你不在时正确完成。让 Claude 展示证据而非断言成功：测试输出、它运行的命令与返回值，或结果截图。审阅证据比你自己重跑验证更快，且对你没盯着的会话也有效。

## 先探索，再规划，再编码

把研究与规划从实现中分离，以避免解决错误问题。让 Claude 直接跳到编码可能产出解决错误问题的代码。使用 plan mode 将探索与执行分离。推荐工作流有四个阶段：

### 1. 探索

进入 plan mode。Claude 读取文件并回答问题，不做修改。

```
claude (plan mode)

read /src/auth and understand how we handle sessions and login. also look at how we manage environment variables for secrets.
```

### 2. 规划

要求 Claude 创建详细实现计划。

```
claude (plan mode)

I want to add Google OAuth. What files need to change? What's the session flow? Create a plan.
```

按 `Ctrl+G` 在文本编辑器中打开计划以直接编辑，然后再让 Claude 继续。

### 3. 实现

退出 plan mode，让 Claude 编码，并对照其计划验证。

```
claude (default mode)

implement the OAuth flow from your plan. write tests for the callback handler, run the test suite and fix any failures.
```

### 4. 提交

要求 Claude 用描述性消息提交并创建 PR。

```
claude (default mode)

commit with a descriptive message and open a PR
```

Plan mode 有用，但也增加开销。对范围清晰、修复很小的任务（如修 typo、加日志行，或重命名变量），直接让 Claude 做。当你对方法不确定、变更修改多个文件，或你不熟悉被修改的代码时，规划最有用。若你能用一句话描述 diff，跳过规划。

## 在 prompt 中提供具体上下文

指令越精确，你需要的纠正越少。Claude 能推断意图，但读不了你的心。引用具体文件、提及约束，并指向示例模式。

| 策略 | 之前 | 之后 |
|------|------|------|
| 限定任务范围。指定哪个文件、什么场景与测试偏好。 | 「为 foo.py 加测试」 | 「为 foo.py 写测试，覆盖用户登出的边界情况。避免 mock。」 |
| 指向来源。引导 Claude 到能回答问题的来源。 | 「为什么 ExecutionFactory 有这么怪的 API？」 | 「浏览 ExecutionFactory 的 git 历史，总结其 API 如何形成」 |
| 引用现有模式。指向代码库中的模式。 | 「加一个日历 widget」 | 「看主页上现有 widget 如何实现以理解模式。HotDogWidget.php 是好例子。按该模式实现新日历 widget，让用户选择月份并前后翻页选年。从零构建，不用代码库中尚未使用的库。」 |
| 描述症状。提供症状、可能位置，以及「修好」的样子。 | 「修登录 bug」 | 「用户报告会话超时后登录失败。检查 src/auth/ 中的认证流，尤其是 token refresh。写复现该问题的失败测试，然后修复」 |

当你在探索且负担得起纠偏时，模糊 prompt 可能有用。像「你会如何改进这个文件？」这样的 prompt 可能浮现你想不到去问的东西。

## 提供丰富内容

用 `@` 引用文件、粘贴截图/图片，或直接 pipe 数据。你可以用几种方式向 Claude 提供丰富数据：

- 用 `@` **引用文件**，而不是描述代码在哪。Claude 在回应前读取文件。
- **直接粘贴图片**。复制/粘贴或拖放图片进 prompt。
- 给出文档与 API 参考的 **URL**。用 `/permissions` 把常用域名加入 allowlist。
- 通过运行 `cat error.log | claude` **pipe 数据**，直接发送文件内容。
- **让 Claude 获取它需要的**。告诉 Claude 用 Bash 命令、MCP 工具或读文件自己拉取上下文。

## 配置你的环境

几个 setup 步骤使 Claude Code 在所有会话中显著更有效。关于扩展功能及何时使用每一个的完整概览，参见 Extend Claude Code。

### 写有效的 CLAUDE.md

运行 `/init` 基于当前项目结构生成起始 CLAUDE.md 文件，再随时间 refining。CLAUDE.md 是 Claude 在每次对话开始时读取的特殊文件。包含 Bash 命令、代码风格与工作流规则。这给 Claude 仅从代码无法推断的持久上下文。`/init` 命令分析你的代码库以检测构建系统、测试框架与代码模式，给你坚实的 refining 基础。

CLAUDE.md 没有要求格式，但保持简短且人类可读。例如：

```markdown
# Code style
- Use ES modules (import/export) syntax, not CommonJS (require)
- Destructure imports when possible (eg. import { foo } from 'bar')

# Workflow
- Be sure to typecheck when you're done making a series of code changes
- Prefer running single tests, and not the whole test suite, for performance
```

运行 `/context` 确认 Claude 加载了该文件。CLAUDE.md 每个会话都会加载，因此只包含广泛适用的内容。对仅有时相关的领域知识或工作流，使用 skills。Claude 按需加载它们，不会让每次对话膨胀。保持简洁。对每一行问：「删掉这行会让 Claude 犯错吗？」若不会，删掉。膨胀的 CLAUDE.md 会使 Claude 忽略你的实际指令！

| ✅ 包含 | ❌ 排除 |
|--------|--------|
| Claude 猜不到的 Bash 命令 | Claude 读代码就能搞清的任何事 |
| 与默认不同的代码风格规则 | Claude 已知道的标准语言约定 |
| 测试指令与偏好的测试运行器 | 详细 API 文档（改为链到文档） |
| 仓库礼仪（分支命名、PR 约定） | 频繁变化的信息 |
| 项目特有的架构决策 | 长解释或教程 |
| 开发环境怪癖（必需的环境变量） | 代码库的逐文件描述 |
| 常见陷阱或非显而易见行为 | 「写干净代码」等自明实践 |

若 Claude 尽管有反对规则仍持续做你不想要的事，文件可能太长、规则被淹没。若 Claude 问你 CLAUDE.md 里已回答的问题，措辞可能有歧义。把 CLAUDE.md 当代码：事情出错时审阅、定期修剪，并通过观察 Claude 行为是否真正转变来测试变更。你可以通过加入强调（如 “IMPORTANT” 或 “YOU MUST”）调谐指令以改进遵循度。

把 CLAUDE.md 检入 git 以便团队贡献。该文件随时间复合增值。CLAUDE.md 可用 `@path/to/import` 语法导入额外文件：

```markdown
See @README.md for project overview and @package.json for available npm commands.

# Additional Instructions
- Git workflow: @docs/git-instructions.md
- Personal overrides: @~/.claude/my-project-instructions.md
```

你可以把 CLAUDE.md 放在多个位置：

- **主目录**（`~/.claude/CLAUDE.md`）：适用于所有 Claude 会话
- **项目根**（`./CLAUDE.md`）：检入 git 与团队共享
- **项目根**（`./CLAUDE.local.md`）：个人项目特定笔记；把该文件加入 `.gitignore` 以免与团队共享
- **父目录**：对 monorepo 有用，`root/CLAUDE.md` 与 `root/foo/CLAUDE.md` 会自动拉入
- **子目录**：Claude 在读取这些目录中的文件时按需拉入子 CLAUDE.md

### 配置权限

用 auto mode 让分类器处理审批、用 `/permissions` allowlist 特定命令，或用 `/sandbox` 做 OS 级隔离。每一种都减少打断，同时让你保持控制。默认情况下，Claude Code 对可能修改系统的动作请求权限：文件写入、Bash 命令、MCP 工具等。这很安全但乏味。第十次审批后你其实不再审阅，只是点过。有三种方式减少这些打断：

- **Auto mode：** 单独的分类器模型审阅命令，只拦截看起来有风险的：范围升级、未知基础设施，或由敌意内容驱动的动作。适合你信任任务总体方向但不想逐步点过的场景
- **Permission allowlists：** 允许你知道安全的特定工具，如 `npm run lint` 或 `git commit`
- **Sandboxing：** 启用限制文件系统与网络访问的 OS 级隔离，允许 Claude 在定义边界内更自由地工作

阅读更多关于 permission modes、permission rules 与 sandboxing。

### 使用 CLI 工具

告诉 Claude Code 在与外部服务交互时使用 `gh`、`aws`、`gcloud`、`sentry-cli` 等 CLI 工具。CLI 工具是与外部服务交互的最上下文高效方式。若你用 GitHub，安装 `gh` CLI。Claude 知道如何用它创建 issue、打开 pull request 与读评论。没有 `gh`，Claude 仍可用 GitHub API，但未认证请求常撞上速率限制。Claude 也擅长学习它尚不知道的 CLI 工具。试试像「用 `foo-cli-tool --help` 了解 foo 工具，然后用它解决 A、B、C」这样的 prompt。

### 连接 MCP server

运行 `claude mcp add` 连接 Notion、Figma 或你的数据库等外部工具。借助 MCP server，你可以让 Claude 从 issue 跟踪器实现功能、查询数据库、分析监控数据、从 Figma 集成设计，并自动化工作流。

### 设置 hooks

对必须每次发生、零例外的动作使用 hooks。Hooks 在 Claude 工作流的特定点自动运行脚本。与建议性的 CLAUDE.md 指令不同，hooks 是确定的，保证动作发生。Claude 可以为你写 hooks。试试「写一个每次文件编辑后运行 eslint 的 hook」或「写一个阻止写入 migrations 文件夹的 hook」。直接编辑 `.claude/settings.json` 手工配置 hooks，并运行 `/hooks` 浏览已配置内容。

### 创建 skills

在 `.claude/skills/` 中创建 `SKILL.md` 文件，给 Claude 领域知识与可复用工作流。Skills 用你的项目、团队或领域特有信息扩展 Claude 的知识。Claude 在相关时自动应用它们，或你可用 `/skill-name` 直接调用。通过向 `.claude/skills/` 添加含 `SKILL.md` 的目录来创建 skill：

```markdown
---
name: api-conventions
description: REST API design conventions for our services
---
# API Conventions
- Use kebab-case for URL paths
- Use camelCase for JSON properties
- Always include pagination for list endpoints
- Version APIs in the URL path (/v1/, /v2/)
```

Skills 也可以定义你直接调用的可重复工作流：

```markdown
---
name: fix-issue
description: Fix a GitHub issue
disable-model-invocation: true
---
Analyze and fix the GitHub issue: $ARGUMENTS.
1. Use `gh issue view` to get the issue details
2. Understand the problem described in the issue
3. Search the codebase for relevant files
4. Implement the necessary changes to fix the issue
5. Write and run tests to verify the fix
6. Ensure code passes linting and type checking
7. Create a descriptive commit message
8. Push and create a PR
```

运行 `/fix-issue 1234` 调用它。对有副作用、你想手工触发的工作流，使用 `disable-model-invocation: true`。

### 创建自定义子 agent

在 `.claude/agents/` 中定义专门助手，Claude 可委派隔离任务。子 agent 在自己的上下文中运行，有自己的一组允许工具。它们对读取许多文件或需要专门聚焦、又不想弄乱主对话的任务有用。

```markdown
---
name: security-reviewer
description: Reviews code for security vulnerabilities
tools: Read, Grep, Glob, Bash
model: opus
---
You are a senior security engineer. Review code for:
- Injection vulnerabilities (SQL, XSS, command injection)
- Authentication and authorization flaws
- Secrets or credentials in code
- Insecure data handling
Provide specific line references and suggested fixes.
```

明确告诉 Claude 使用子 agent：「用子 agent 审阅这段代码的安全问题。」

### 安装插件

运行 `/plugin` 浏览 marketplace。Plugins 无需配置即可添加 skills、工具与集成。Plugins 把 skills、hooks、子 agent 与 MCP server 打包成来自社区与 Anthropic 的单一可安装单元。若你用类型化语言，安装 code intelligence plugin 以给 Claude 精确符号导航与编辑后的自动错误检测。关于在 skills、子 agent、hooks 与 MCP 之间选择的指导，参见 Extend Claude Code。

## 有效沟通

你与 Claude Code 沟通的方式显著影响结果质量。

### 询问代码库问题

问 Claude 你会问资深工程师的问题。接入新代码库时，用 Claude Code 学习与探索。你可以问 Claude 会问另一位工程师的同类问题：

- 日志如何工作？
- 我如何做新的 API 端点？
- `foo.rs` 第 134 行的 `async move { ... }` 做什么？
- `CustomerOnboardingFlowImpl` 处理哪些边界情况？
- 为什么这段代码在第 333 行调用 `foo()` 而不是 `bar()`？

这样使用 Claude Code 是有效的入职工作流，缩短 ramp-up 时间并降低对其他工程师的负载。无需特殊 prompting：直接提问。

### 让 Claude 采访你

对更大功能，先让 Claude 采访你。从最小 prompt 开始，要求 Claude 用 `AskUserQuestion` 工具采访你。Claude 会问你可能尚未考虑的事，包括技术实现、UI/UX、边界情况与权衡。发送前把 `[brief description]` 换成你的功能。

```
I want to build [brief description]. Interview me in detail using the AskUserQuestion tool. Ask about technical implementation, UI/UX, edge cases, concerns, and tradeoffs. Don't ask obvious questions, dig into the hard parts I might not have considered. Keep interviewing until we've covered everything, then write a complete spec to SPEC.md.
```

规格完成后，开一个新会话执行它。新会话有专注于实现的干净上下文，你有可参考的书面规格。最有用的规格是自包含的：它们命名涉及的文件与接口、声明范围外内容，并以证明功能有效的端到端验证步骤结束。把规格做精确所花的时间，比盯着实现所花的时间更值。

## 管理你的会话

对话是持久且可逆的。利用这一点！

### 尽早且经常纠偏

一旦发现 Claude 跑偏就纠正它。最好结果来自紧密反馈循环。尽管 Claude 偶尔第一次就完美解决问题，快速纠正通常更快产出更好方案。

- **Esc：** 用 Esc 键在动作中途停止 Claude。上下文保留，因此你可以重定向。
- **Esc + Esc 或 `/rewind`：** 连按 Esc 两次或运行 `/rewind` 打开 rewind 菜单，恢复先前对话与代码状态，或从选定消息总结。
- **「Undo that」：** 让 Claude 撤销其变更。
- **`/clear`：** 在无关任务之间重置上下文。带无关上下文的长会话会降低性能。

若你在同一会话中对同一问题纠正 Claude 超过两次，上下文已被失败方法弄乱。运行 `/clear` 并用融入你所学的更具体 prompt 重新开始。带更好 prompt 的干净会话几乎总是胜过带累积纠正的长会话。

### 积极管理上下文

在无关任务之间运行 `/clear` 以重置上下文。Claude Code 在接近上下文限制时自动压缩对话历史，保留重要代码与决策同时腾出空间。在长会话中，Claude 的上下文窗口可能填满无关对话、文件内容与命令。这会降低性能，有时分散 Claude 的注意。

- 在任务之间频繁使用 `/clear` 以完全重置上下文窗口
- 当自动压缩触发时，Claude 总结最重要的内容，包括代码模式、文件状态与关键决策
- 要更多控制，运行 `/compact <instructions>`，如 `/compact Focus on the API changes`
- 要只压缩部分对话，用 Esc + Esc 或 `/rewind`，选择消息检查点，并选择 Summarize from here 或 Summarize up to here。前者压缩该点之后的消息同时保持更早上下文完整；后者压缩更早消息同时保持近期消息完整。参见 Restore vs. summarize。
- 在 CLAUDE.md 中用类似「When compacting, always preserve the full list of modified files and any test commands」的指令自定义压缩行为，确保关键上下文在总结后幸存
- 对不需要留在上下文中的快速问题，使用 `/btw`。答案出现在可关闭的叠加层中，从不进入对话历史，因此你可以在不增长上下文的情况下查细节。

### 用子 agent 做调查

用「use subagents to investigate X」委派研究。它们在单独上下文中探索，保持你的主对话干净以便实现。由于上下文是你的根本约束，子 agent 是最强大的工具之一。当 Claude 研究代码库时它读很多文件，全部消耗你的上下文。子 agent 在单独上下文窗口中运行并回报摘要：

```
Use subagents to investigate how our authentication system handles token refresh, and whether we have any existing OAuth utilities I should reuse.
```

子 agent 探索代码库、读相关文件，并带回发现，全程不弄乱你的主对话。你也可以在 Claude 实现某事后用子 agent 做验证：

```
use a subagent to review this code for edge cases
```

### 用检查点 rewind

你发送的每个 prompt 创建一个检查点。你可以把对话、代码或两者恢复到任何先前检查点。Claude 在每次变更前自动快照文件，以便检查点能恢复它们。连按 Escape 或运行 `/rewind` 打开 rewind 菜单。你可以只恢复对话、只恢复代码、恢复两者，或从选定消息总结。参见 Checkpointing 了解详情。与其仔细规划每一步，你可以告诉 Claude 试冒险的东西。若不行，rewind 再试不同方法。检查点与对话一起保存，因此你可以关闭终端、稍后恢复会话，仍能 rewind。检查点只跟踪通过 Claude 文件编辑工具做的变更。通过 Bash 命令或外部进程做的变更不会被捕获。这不是 git 的替代品。

### 恢复对话

用 `/rename` 命名会话，并把它们当分支对待：每个工作流有自己的持久上下文。Claude Code 在本地保存对话，因此当任务跨多次工作时你不必重新解释上下文。运行 `claude --continue` 接上最近会话，或 `claude --resume` 从列表选择。给会话描述性名称如 `oauth-migration` 以便稍后找到。参见 Manage sessions 了解恢复、分支与命名控制的完整集合。

## 自动化与扩展

一旦你与一个 Claude 协作有效，用并行会话、非交互模式与 fan-out 模式倍增产出。到目前为止的一切假设一个人类、一个 Claude 与一次对话。但 Claude Code 水平扩展。本节技术展示如何做得更多。

### 运行非交互模式

在 CI、pre-commit hooks 或脚本中使用 `claude -p "prompt"`。为流式 JSON 输出添加 `--output-format stream-json --verbose`。用 `claude -p "your prompt"`，你可以非交互运行 Claude，无需交互 prompt。除非传 `--no-session-persistence`，运行仍创建可恢复会话。非交互模式是你把 Claude 集成进 CI 流水线、pre-commit hooks 或任何自动化工作流的方式。输出格式让你程序化解析结果：纯文本、JSON 或流式 JSON。

```bash
# 一次性查询
claude -p "Explain what this project does"

# 供脚本用的结构化输出
claude -p "List all API endpoints" --output-format json

# 供实时处理的流式输出
claude -p "Analyze this log file" --output-format stream-json --verbose
```

第一条命令打印纯文本。`json` 格式返回带 `result` 字段的单个 JSON 对象。`stream-json` 格式每行打印一个 JSON 对象，以 init 事件开始。

### 运行多个 Claude 会话

并行运行多个 Claude 会话以加速开发、跑隔离实验，或启动复杂工作流。选择适合你想亲自做多少协调的并行方式：

- **Worktrees：** 在隔离的 git checkout 中运行独立 CLI 会话，使编辑不冲突
- **Desktop app：** 可视化管理多个本地会话，每个在自己的 worktree 中
- **Claude Code on the web：** 在 Anthropic 管理的云基础设施上、隔离 VM 中运行会话
- **Agent teams：** 多会话的自动化协调，带共享任务、消息与团队负责人

除并行化工作外，多会话启用质量聚焦工作流。新鲜上下文改进代码审查，因为 Claude 不会偏向它刚写的代码。例如，使用 Writer/Reviewer 模式：

| 会话 A（Writer） | 会话 B（Reviewer） |
|-----------------|-------------------|
| 为我们的 API 端点实现 rate limiter | 审阅 @src/middleware/rateLimiter.ts 中的 rate limiter 实现。寻找边界情况、竞态条件，以及与现有 middleware 模式的一致性。 |
| 这是审查反馈：[会话 B 输出]。处理这些问题。 | |

你可以对测试做类似事：让一个 Claude 写测试，再让另一个写代码通过它们。

### 跨文件 fan out

循环任务并对每个调用 `claude -p`。用 `--allowedTools` 为批处理操作限定权限。对大型迁移或分析，你可以把工作分布到许多并行 Claude 调用：

1. **生成任务列表** — 让 Claude 列出所有需要迁移的文件（例如「列出全部 2,000 个需要迁移的 Python 文件」）
2. **写脚本循环该列表：**

```bash
for file in $(cat files.txt); do
  claude -p "Migrate $file from React to Vue. Return OK or FAIL." \
    --allowedTools "Edit,Bash(git commit *)"
done
```

3. **在几个文件上测试，再规模运行** — 根据前 2–3 个文件出的问题 refining prompt，再在全集上运行。

`--allowedTools` 标志限制 Claude 能做什么，在无人值守运行时这很重要。你也可以把 Claude 集成进现有数据/处理流水线：

```bash
claude -p "<your prompt>" --output-format json | your_command
```

开发时用 `--verbose` 调试，生产中关掉。

### 用 auto mode 自主运行

对带后台安全检查的不间断执行，使用 auto mode。分类器模型在命令运行前审阅它们，拦截范围升级、未知基础设施与由敌意内容驱动的动作，同时让例行工作无提示继续。

```bash
claude --permission-mode auto -p "fix all lint errors"
```

对带 `-p` 标志的非交互运行，若分类器反复阻塞动作，auto mode 会中止，因为没有用户可回退。参见 when auto mode falls back 了解阈值。

### 加入对抗性审查步骤

在把任务当完成之前，让子 agent 在新鲜上下文中审阅 diff 并报告缺口。Claude 无人值守工作越久，在把工作算完成前的独立检查越重要。在新鲜子 agent 上下文中运行的审查者只看到 diff 与你给的标准，看不到产生变更的推理，因此它按自身条件评估结果。

对正确性检查，运行捆绑的 `/code-review` skill，它在新鲜子 agent 中审阅当前 diff 的 bug 并把发现返回会话。若改为对照你的计划检查 diff，自己写审查 prompt。命名要检查的工作、对照的计划，以及什么算 finding：

```
Use a subagent to review the rate limiter diff against PLAN.md. Check that every requirement is implemented, the listed edge cases have tests, and nothing outside the task's scope changed. Report gaps, not style preferences.
```

因为审查者作为子 agent 运行，实现会话直接收到缺口，可修复并重新审查而无需你在窗口间复制发现。对更长的自主运行，agent team 可在许多任务间保持该循环，而你抽查记录的发现。

被 prompt 去找缺口的审查者通常会报告一些，即使工作扎实——因为那正是它被要求做的。追逐每个 finding 导致过度工程：额外抽象层、防御代码，以及不可能发生情况的测试。告诉审查者只标记影响正确性或既定需求的缺口，其余当作可选。

## 避免常见失败模式

这些是常见错误。及早识别可节省时间：

**厨房水槽会话。** 你从一个任务开始，然后问 Claude 无关的事，再回到第一个任务。上下文充满无关信息。**修复：** 在无关任务之间 `/clear`。

**反复纠正。** Claude 做错了，你纠正它，仍错，你再纠正。上下文被失败方法污染。**修复：** 两次失败纠正后，`/clear` 并写更好的初始 prompt，融入你所学。

**过度规定的 CLAUDE.md。** 若 CLAUDE.md 太长，Claude 忽略一半，因为重要规则淹没在噪声中。**修复：** 无情修剪。若 Claude 没有该指令已正确做事，删掉它或转为 hook。

**信任然后验证的缺口。** Claude 产出看起来合理但不处理边界情况的实现。**修复：** 始终提供验证（测试、脚本、截图）。若你无法验证，不要发布。

**无限探索。** 你让 Claude「调查」某事而不限定范围。Claude 读数百个文件，填满上下文。**修复：** 狭隘限定调查范围，或用子 agent 使探索不消耗你的主上下文。

## 培养你的直觉

本指南中的模式不是一成不变的。它们是一般有效的起点，但可能不是每种情况的最优。有时你应让上下文累积，因为你深陷一个复杂问题且历史有价值。有时你应跳过规划、让 Claude 自己弄，因为任务是探索性的。有时模糊 prompt 恰到好处，因为你想看 Claude 如何解释问题再约束它。

注意什么有效。当 Claude 产出出色输出时，注意你做了什么：prompt 结构、你提供的上下文、你所处的模式。当 Claude 挣扎时，问为什么。上下文太吵？prompt 太模糊？任务对一次 pass 太大？随时间你会培养没有指南能捕获的直觉。你会知道何时具体何时开放、何时规划何时探索、何时清理上下文何时让它累积。

## 相关资源

- **How Claude Code works**：agentic 循环、工具与上下文管理
- **Extend Claude Code**：skills、hooks、MCP、子 agent 与 plugins
- **Common workflows**：调试、测试、PR 等的逐步配方
- **CLAUDE.md**：存储项目约定与持久上下文

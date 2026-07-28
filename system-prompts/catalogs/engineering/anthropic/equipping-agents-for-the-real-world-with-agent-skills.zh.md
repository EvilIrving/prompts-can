# 用 Agent Skills 让智能体适应真实世界

**原文：** https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills
**公司：** Anthropic
**类型：** Engineering
---

Claude 很强大，但真实工作需要程序性知识与组织语境。我们推出 Agent Skills（智能体技能）：一种用文件与文件夹构建专业化智能体的新方式。

**更新：** 我们已将 Agent Skills 发布为跨平台可移植的开放标准。（2025 年 12 月 18 日）

随着模型能力提升，我们现在可以构建在完整计算环境中交互的通用智能体。例如 Claude Code 可借助本地代码执行与文件系统，跨领域完成复杂任务。但当这些智能体更强大时，我们需要更可组合、可扩展、可移植的方式，为它们装备领域专长。

这促使我们创建了 **Agent Skills**：由指令、脚本与资源组成的有组织文件夹，智能体可动态发现并加载，从而在特定任务上表现更好。Skills 通过把你的专长打包成 Claude 可组合的资源来扩展能力，把通用智能体变成契合你需求的专业化智能体。

为智能体构建 skill，就像为新员工编写入职指南。不必再为每个用例构建零散、定制设计的智能体，任何人现在都可以通过捕获与分享程序性知识，用可组合能力特化自己的智能体。本文将说明 Skills 是什么、如何工作，以及构建自己的 skill 的最佳实践。

*Skill 是一个包含 SKILL.md 的目录，内含有组织的指令、脚本与资源文件夹，为智能体提供额外能力。*

## Skill 的结构

要看 Skills 如何运作，我们以一个真实例子走一遍：驱动 Claude 近期推出的文档编辑能力的 skill 之一。Claude 对理解 PDF 已很了解，但直接操作 PDF（例如填写表单）的能力有限。这个 PDF skill 让我们为 Claude 赋予这些新能力。

最简单时，skill 就是一个包含 `SKILL.md` 文件的目录。该文件必须以 YAML frontmatter 开头，其中包含一些必需的元数据：`name` 与 `description`。启动时，智能体会将每个已安装 skill 的 `name` 与 `description` 预加载到其 system prompt 中。

这些元数据是**渐进式披露**（progressive disclosure）的第一层：它提供刚好足够的信息，让 Claude 知道何时应使用每个 skill，而无需把全部内容载入上下文。该文件的正文是第二层细节。若 Claude 认为该 skill 与当前任务相关，就会通过把完整 `SKILL.md` 读入上下文来加载它。

*SKILL.md 必须以包含 name 与 description 的 YAML Frontmatter 开头；这些信息在启动时被载入 system prompt。*

当 skill 变复杂时，可能包含过多上下文无法塞进单个 `SKILL.md`，或仅在特定场景下相关的上下文。此时，skill 可在目录中打包额外文件，并从 `SKILL.md` 按名引用。这些额外链接文件是第三层（及更深层）细节，Claude 可按需选择导航与发现。

在下面的 PDF skill 中，`SKILL.md` 引用了两个额外文件（`reference.md` 与 `forms.md`），skill 作者选择与核心 `SKILL.md` 一起打包。通过把填表说明移到单独文件（`forms.md`），作者能保持 skill 核心精简，并信任 Claude 仅在填写表单时才读取 `forms.md`。

*你可以把更多上下文（通过额外文件）纳入 skill，再由 Claude 根据 system prompt 触发。*

**渐进式披露是使 Agent Skills 灵活且可扩展的核心设计原则。** 就像一本组织良好的手册：先有目录，再是具体章节，最后是详细附录——skills 让 Claude 仅在需要时加载信息：

拥有文件系统与代码执行工具的智能体，在处理某任务时不必把整个 skill 读入上下文窗口。这意味着可打包进 skill 的上下文量实际上没有上限。

## Skills 与上下文窗口

下图展示当用户消息触发 skill 时，上下文窗口如何变化。

*Skills 通过 system prompt 在上下文窗口中被触发。*

所示操作序列：

1. 开始时，上下文窗口包含核心 system prompt、每个已安装 skill 的元数据，以及用户的初始消息；
2. Claude 通过调用 Bash 工具读取 `pdf/SKILL.md` 内容来触发 PDF skill；
3. Claude 选择读取与 skill 一起打包的 `forms.md` 文件；
4. 最后，Claude 在从 PDF skill 加载相关指令后，继续处理用户任务。

## Skills 与代码执行

Skills 也可包含代码，供 Claude 按需作为工具执行。

大语言模型擅长许多任务，但某些操作更适合传统代码执行。例如，用 token 生成来排序列表，远比直接运行排序算法昂贵。除效率外，许多应用需要只有代码才能提供的确定性可靠性。

在我们的例子中，PDF skill 包含一段预写的 Python 脚本，用于读取 PDF 并提取全部表单字段。Claude 可运行该脚本，而无需把脚本或 PDF 载入上下文。又因代码是确定性的，该工作流一致且可重复。

*Skills 也可包含代码，供 Claude 根据任务性质自行决定作为工具执行。*

## 开发与评估 Skills

以下是开始编写与测试 skills 的一些实用指南：

**从评估开始：** 通过在代表性任务上运行智能体，观察其在何处卡住或需要额外上下文，识别能力缺口。再增量构建 skills 以补齐这些短板。

**为规模化而结构化：** 当 `SKILL.md` 变得臃肿时，将内容拆到单独文件并引用。若某些上下文互斥或很少一起使用，保持路径分离可降低 token 用量。最后，代码既可作可执行工具，也可作文档。应明确 Claude 是直接运行脚本，还是把它们读入上下文作为参考。

**从 Claude 的视角思考：** 观察 Claude 在真实场景中如何使用你的 skill，并据此迭代：留意意外轨迹或对某些上下文的过度依赖。特别关注 skill 的 `name` 与 `description`——Claude 会用它们决定是否针对当前任务触发该 skill。

**与 Claude 一起迭代：** 当你与 Claude 协作完成任务时，请它把成功方法与常见错误沉淀为 skill 中可复用的上下文与代码。若使用 skill 完成任务时偏离轨道，请它反思哪里出了问题。这有助于发现 Claude 真正需要什么上下文，而不是事先猜测。

## 使用 Skills 时的安全考量

Skills 通过指令与代码为 Claude 提供新能力。这使它们强大，也意味着恶意 skill 可能在使用环境中引入漏洞，或引导 Claude 外泄数据、执行非预期操作。

我们建议**仅从可信来源安装 skills**。从可信度较低的来源安装时，使用前请彻底审计。先从阅读 skill 中打包的文件内容开始，理解它做什么，尤其关注代码依赖与捆绑资源（如图片或脚本）。同样，注意 skill 内指示 Claude 连接潜在不可信外部网络源的指令或代码。

## Skills 的未来

Agent Skills 目前已在 Claude.ai、Claude Code、Claude Agent SDK 与 Claude Developer Platform 上得到支持。

未来几周，我们将继续添加支持 Skills 全生命周期的功能：创建、编辑、发现、分享与使用。我们尤其期待 Skills 帮助组织与个人与 Claude 分享其上下文与工作流。我们也将探索 Skills 如何通过教会智能体更复杂、涉及外部工具与软件的工作流，来与 Model Context Protocol（MCP）服务器互补。

更长远地，我们希望让智能体能够自行创建、编辑与评估 Skills，把自身行为模式固化为可复用能力。

Skills 概念简单，格式也相应地简单。这种简单性使组织、开发者与终端用户更容易构建定制智能体并赋予新能力。

我们期待看到人们用 Skills 构建什么。今天就可以从我们的 Skills 文档与 cookbook 开始。

## 致谢

撰写：Barry Zhang、Keith Lazuka 与 Mahesh Murag——他们都很喜欢文件夹。特别感谢 Anthropic 内部众多倡导、支持并构建 Skills 的同事。

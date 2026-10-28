---
name: onacat-help
description: "引导用户完成 dstack 安装配置、使用 /onacat-mode，以及为特定任务选择匹配的 skill、playbook 或 principle。输入 /onacat-help 附带问题即可调用。"
license: MIT
---

# onacat help

解答用户关于 dstack 的疑问，为其提供可直接发送的提示词模板，并附带答案来源的文件链接。对于咨询求助类问题，不要擅自开始执行任务。用户是在询问如何操作，而 dstack 运行会消耗真实 token，把触发执行的决定权留给用户。

明确指派具体任务的消息（如“用 dstack 帮我修这个 bug”）不属于咨询求助。直接阅读 [`onacat-mode`](../onacat-mode/SKILL.md)，在其规范下推进工作，并简要提示一次如何保持该模式开启。

本文件将各类问题映射到包含对应答案的具体 skill 和指南页面。各文件拥有最终解释权。在引用前先阅读目标文件，若与本映射表存在出入，以目标文件为准。此处的本地链接指向已安装的插件目录，用户可能无法直接点开，因此同时向用户提供公开访问链接：`https://github.com/cursor/plugins/blob/main/dstack/` 拼接对应文件相对路径。

## 摸清用户真实诉求

从用户输入及上下文推断真实需求。遇到明确的场景诉求（如“评审 PR 应该用哪个 skill？”），直接跳至对应章节。若意图不明，抛出一个包含下列选项的多选题，随后仅解答其选中的章节：

- 初始安装配置
- 使用 `/onacat-mode` 开启任务
- 针对具体场景选择 skill
- 拯救跑偏的任务运行
- 定制专属 dstack

检查可能改变答案的客观环境，仅在确实影响结论时说明：

- 项目中缺少 `verify-*` skill 或其他应用 harness（测试套件/执行框架），意味着 agent 缺乏脚本化驱动应用的途径。当用户询问如何证明改动生效时，推荐使用 `/create-verification-skill`。

## 初始安装配置

dstack 是一套纯粹的 Agent Skills 规则包。无需额外配置：无需配置模型、无需配置角色、无需插件清单文件。只需将 `skills/` 目录复制或软链接到当前 harness 扫描 skill 的路径下即可生效。

| Harness | Skills 存放目录 |
|---|---|
| pi | `~/.agents/skills/`、`.agents/skills/`，或作为 pi package |
| Claude Code | `~/.claude/skills/` 或 `.claude/skills/` |
| Grok | `~/.grok/skills/` 或 `.grok/skills/` |
| Codex | `~/.codex/skills/` 或 `.codex/skills/` |
| Cursor | `~/.cursor/skills/` 或 `.cursor/skills/` |

使用 `/onacat-mode`、明确的目标以及明确可判定成败的校验命令开启真实任务。[README](../../README.md) 与[指南第 1 篇](../../docs/guide/01-setup.md)提供了完整细节。可参考 [`references/prompting.md`](references/prompting.md) 协助用户打磨其首条提示词。

若用户担心成本消耗，讲清 token 消耗去向以及省 token 的方法：dstack 的额外开销主要来自 subagent（子代理）以及多方评审机制；缩减评审人员数量即可降低消耗，且子单元默认继承当前会话模型。把 `/onacat-mode` 留给需要高度严谨的关键任务。

dstack 与底层 harness 无关。每个 skill 都是严格遵循 [Agent Skills 规范](https://agentskills.io/specification) 的纯 `SKILL.md`，因此同一目录可在 pi、Claude Code、Grok、Codex、Cursor 以及任何支持 SKILL.md 的平台中加载生效。仅有两点差异：skill 文件存放路径，以及唤起 subagent 的具体方式。[`references/harnesses.md`](../onacat-mode/references/harnesses.md) 汇总了这两项差异。

## 使用 `/onacat-mode` 开启任务

`/onacat-mode` 将任务匹配到对应的 playbook（运行剧本），把 playbook 的各阶段步骤复制到待办列表中，并在步骤需要时调度其他 skill。跳过的步骤在列表中保留为 `skip: <原因>`。一条优质的提示词应明确目标以及如何判定完成，不要在提示词里罗列 skill，因为手工编写的顺序往往会遗漏或打乱 playbook 本应坚守的步骤。协助起草前先阅读 [`references/prompting.md`](references/prompting.md)。[指南第 2 篇](../../docs/guide/02-onacat-mode.md)包含丰富示例。

如何保持该模式持续生效取决于具体的 harness。在 pi 中，skill 按需加载：任务意图匹配时模型会自动引入，或者用户使用 `/skill:onacat-mode` 显式强制加载。其他 harness 则通过各自的 slash 命令加载。在所有平台通用的标准操作是：用 `/onacat-mode`（或当前 harness 等效命令）开启新任务，并陈述目标。

对话中途输入“new task”，会促使该模式重新匹配新的 playbook。`/onacat-mode` 已经为其 playbook 步骤拉起的 subagent 默认配置了 `onacat-agent` 角色。若希望你自己拉起的 subagent 具备相同工作风格，在 harness 的唤起调用中指定该角色名即可。

## 选择合适的 skill

默认选择通常是 `/onacat-mode`，它会在步骤推进时按需调度绝大多数其他能力。当用户希望比 playbook 标准配置更深入或更精简地执行某项动作时，直接推荐特定 skill。推荐前先通读该 skill，并附带一条提示词示例。

| 用户的诉求 | 推荐使用的 Skill |
|---|---|
| 以高度严谨的标准执行任何复杂任务 | [`/onacat-mode`](../onacat-mode/SKILL.md) |
| 在开始前核验 agent 是否真正理解自身目标与待解问题 | [`/in-your-own-words`](../in-your-own-words/SKILL.md) |
| 在发送前深化提示词（而非单纯扩充字数）：融入顶尖专家的考量、原始素材与实证方法以及外部校验机制。仅返回打磨后的提示词，不执行任务 | [`/sharpen`](../sharpen/SKILL.md) |
| 摸清现有代码运转逻辑，或新代码应该放在何处 | [`/how`](../how/SKILL.md) |
| 探究现有代码为何如此设计，或特定数值从何而来 | [`/why`](../why/SKILL.md) |
| 用通俗大白话理解某项变更或子系统 | [`/teach`](../teach/SKILL.md) |
| 快速回顾自己在该主题上的近期工作历史 | [`/recall`](../recall/SKILL.md) |
| 用日常语言与简明图示同步本对话自上次发言以来的变动，列出所有待决事项且仅凭回复即可定夺 | [`/ketchup`](../ketchup/SKILL.md) |
| 排查微小的 diff 可能在自身之外引发的破坏 | [`/blast-radius`](../blast-radius/SKILL.md) |
| 在编写跨函数边界的代码前敲定类型定义与模块结构 | [`/architect`](../architect/SKILL.md) |
| 针对同一需求产出多份方案，取长补短融合成最佳方案 | [`/arena`](../arena/SKILL.md) |
| 跨不同切片并行检查，或多路竞速推进 | [`/swarm`](../swarm/SKILL.md) |
| 引入多模型交叉审查 diff 并全力挑刺寻找破绽 | [`/interrogate`](../interrogate/SKILL.md) |
| 具备廉价本地测试条件时，以测试先行（test-first）方式修复 bug | [`/tdd`](../tdd/SKILL.md) |
| 对 `.ts` 或 `.tsx` 代码应用 TypeScript 工程最佳实践 | [`/typescript-best-practices`](../typescript-best-practices/SKILL.md) |
| 评审前由非编写者视角的审查单元彻底清理无用注释 | [`/no-comments`](../no-comments/SKILL.md) |
| 清除散文正文中的 AI 味与套话废话 | [`/unslop`](../unslop/SKILL.md) |
| 严格按高标准编写文档、RFC、README、PR 描述或 commit message | [`/technical-writing`](../technical-writing/SKILL.md) |
| 用大白话重新听一遍上一条回复 | [`/bro`](../bro/SKILL.md) |
| 为 agent 提供一套脚本化手段来驱动真实应用并验证行为 | [`/create-verification-skill`](../create-verification-skill/SKILL.md) |
| 让验证 skill 及其功能映射清单重新与应用保持同步 | [`/maintain-verification-skill`](../maintain-verification-skill/SKILL.md) |
| 在对外汇报或采信性能数据前严格审查指标真伪 | [`/benchmark-checklist`](../benchmark-checklist/SKILL.md) |
| 执行大规模、跨模块变更，或适合离线后异步评审的任务 | [`/figure-it-out`](../figure-it-out/SKILL.md) |
| 在运行过程中持续记录决策日志，并在事后展开复盘 | [`/show-me-your-work`](../show-me-your-work/SKILL.md) |
| 将个人的独特工作习惯沉淀为专属的模式 skill | [`/automate-me`](../automate-me/SKILL.md) |
| 任务完成后将经验教训沉淀转化为 skill 的规则修改 | [`/reflect`](../reflect/SKILL.md) |
| 杜绝 agent 在当前仓库反复重蹈相同覆辙 | [`/correct`](../correct/SKILL.md) |
| 探查 dstack 内部能力与使用方法 | `/onacat-help` |

若同级目录下的某个 skill 未在表中列出，阅读其 frontmatter 并根据 description 进行路由。`principle-*` 类目录均在后文的原则章节统一说明。

容易混淆的场景辨析：

- `/how` 解释代码在做什么。`/why` 解释设计背后的根由。`/teach` 调用两者并将结论用通俗大白话娓娓道来。
- `/arena` 向所有工作单元派发完全相同的任务，融合各方亮点。`/swarm` 将任务拆分为多个切片或执行多路竞速，最终汇合成一份报告。
- `/architect` 在敲定设计后紧接着落地实现。加上“with checkpoint”可在编写代码前暂停等待人工审查设计。
- `/interrogate` 专注于审查 diff 本身。`/blast-radius` 排查 diff 之外可能引起的破坏，并证明确保改动安全的核心事实。
- `/recall` 重建跨越近期多个对话的历史上下文。`/ketchup` 仅同步本对话中自用户上一条发言以来的进展。恢复特定对话或分支属于 Session pickup playbook 的范畴。
- `/figure-it-out` 针对单个任务规划严谨的运行流程。Orchestrate playbook 负责统筹跨越数天、涵盖多个 PR 的庞大工程。Autonomous run playbook 则持续驱动单一任务直至达成退出条件。

dstack 不包含的功能：

- `/deslop` 是独立的外部 skill，dstack 未内置收录。
- 部分 harness 自带 `/loop` 与 `/create-skill`；dstack 本身不提供。此处长效任务运行采用调度器登记配合等待机制，见 [`../onacat-mode/references/local-execution.md`](../onacat-mode/references/local-execution.md)。
- dstack 没有 `/orchestrate` 这个 skill。Orchestrate 是 `/onacat-mode` 内部的一个 playbook。若斜杠菜单中出现了 `/orchestrate`，说明来自其他外部扩展包。

## Playbook 与 Principle

Playbook 是 `/onacat-mode` 内部维护的步骤清单，并非独立 skill，因此没有单独的 slash 命令。在 `/onacat-mode` 内部，陈述具体任务即可自动匹配，下列短语可直接精确触发对应剧本：

- “babysit this pr” 或 “check on pr 123” 触发 Babysit。它将 PR 持续推进至就绪合并状态便自动停下。除非用户明确要求合并、合入或发布，否则绝不擅自执行 merge。
- “land the stack” 触发 Shipping。
- “take over this branch” 触发 Session pickup。
- “pause safely” 触发 Pause safely。
- “full autopilot on this queue” 触发 Autopilot-full。“autopilot, don't merge” 触发 Autopilot-stack。
- “run the eval playbook” 触发 Eval。

脱离 `/onacat-mode` 时，类似“babysit this pr”的短语可能会触发当前 harness 自身同类功能的内置 skill。[`onacat-mode`](../onacat-mode/SKILL.md) 的 Playbooks 章节列出了所有 playbook 及其适用条件。[指南第 6 篇](../../docs/guide/06-verify-and-ship.md)涵盖了发起、跟进和合入 PR 的全过程。

dstack 没有专门的规划类 skill。各个 harness 自身的 plan 模式可与 dstack 并行配合。针对跨多阶段或堆叠 PR 的复杂工作，在 `/onacat-mode` 下要求制定规划会触发 [Multi-phase plan playbook](../onacat-mode/playbooks/multi-phase-plan.md)，它只负责编写方案而不擅自实现。对于架构设计疑问，通过 Prototype playbook 或 `/architect` 先在代码中摸清可行性。

Principle 是表达单项核心工程准则的单规则 skill，`/onacat-mode` 会在回复中阅读并引用它们。用户很少需要主动调用，通常在对话中直接用名字引导 agent，例如“遵守 prove it works，把真实运行输出拿给我看”。在命令行输入 `/principle-<name>` 依然可以按需加载对应原则。[指南第 8 篇](../../docs/guide/08-principles.md)列出了全部原则。

## 跑偏任务的挽救方法

| 异常症状 | 修复对策 |
|---|---|
| 经过几轮对话后模式不再生效 | 该 skill 仅单轮加载生效。每次开启新任务时加上 `/onacat-mode`，或再次显式强制加载该 skill。 |
| 提出的疑问被当成上一任务的下一步继续执行 | 发送“new task”，或者明确告知当前这轮不需要加载该模式。 |
| 运行成本超出预期 | 参见前文“初始安装配置”中关于成本控制的说明。 |
| 某个 skill 没有自动加载 | 模型根据 description 匹配 skill。未命中时直接在消息中明确点名该 skill，并在编辑 description 时保持关键词精准。 |
| 并行的 agent 互相覆盖了代码 | 为每个 agent 分配专属的 worktree（工作区）。 |
| 通宵运行一直在跑却没有任何产出 | 循环需要的是明确可判定成败的校验命令，而不是单纯设定运行时间。参见[指南第 7 篇](../../docs/guide/07-overnight.md)。 |
| 回复仅凭构建成功就声称任务完成 | 要求其展示真实的执行命令、业务流转、持久化存储值或性能 profile 数据。这正是 prove-it-works 原则的核心要求。 |

针对任务执行发生漂移的情况，[`references/prompting.md`](references/prompting.md) 提供了各类一句话纠偏指令。[指南第 10 篇](../../docs/guide/10-recipes-and-pitfalls.md)汇总了更多常见踩坑点与实战范式。

## 定制专属 dstack

- [`/automate-me`](../automate-me/SKILL.md)：从用户自身的历史对话中提炼起草个人专属模式 skill，与 `/onacat-mode` 搭配使用。
- [`/reflect`](../reflect/SKILL.md)：在任务会话结束后，将经验教训转化为经用户确认的 skill 规则修订。
- `/onacat-mode write a skill for <workflow>`：运行 authoring playbook 编写新 skill。Eval playbook 用于对 skill 的变更进行盲测评估。
- 修复表现异常的 skill 时，在独立的专用 PR 中进行，切勿混杂在业务需求开发的代码变更中。

[指南第 9 篇](../../docs/guide/09-make-it-yours.md)对上述内容均有详细阐述。

## 回复要求

答案先行。至多在代码块中给出一份提示词示例（优先从 [`references/recipes.md`](references/recipes.md) 中选取匹配项进行适配），随后附上对应文件的访问链接。保持简短，除非用户明确要求展示全景地图。
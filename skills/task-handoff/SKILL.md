---
name: task-handoff
description: >-
  Use only when the user explicitly requests a task handoff, cross-context or
  cross-agent transfer, continuation packet, session-reset recovery context, or
  material that lets another executor resume an active task. Do not trigger for
  a conversation recap, durable project memory, or merely because work remains
  unfinished. 仅当用户明确要求任务交接、跨上下文或跨执行者接续、会话重置前的
  恢复材料，或要求下一位执行者继续当前任务时使用；不得用于普通会话摘要、长期
  项目记忆，也不得仅因任务尚未完成而触发。
---

# Task Handoff / 任务交接

## When to use / 何时使用

Activate this skill only after an explicit request for a task handoff, cross-window or cross-agent transfer, pre-reset recovery context, or equivalent material for resuming an active task.

仅在用户明确要求任务交接、跨窗口或跨执行者接续、会话重置前的恢复上下文，或其他用于继续当前任务的等价材料时启用本技能。

Do not activate it merely because work remains unfinished, the user pauses, the conversation seems likely to end, the topic changes, or the user is evaluating, editing, or discussing this skill itself. A request that only asks what happened belongs to `session-summary`. Durable knowledge that should affect future project work belongs to `project-memory`; do not write `PROJECT_MEMORY.md` from this skill.

不得仅因工作尚未完成、用户暂停、对话似乎即将结束、话题发生变化，或用户正在评价、修改或讨论本技能本身而启用。仅复盘“发生了什么”时使用 `session-summary`；需要长期影响项目工作的知识使用 `project-memory`，本技能不写入 `PROJECT_MEMORY.md`。

## Objective / 目标

Create a self-contained task-state record that enables the next executor to resume accurately without rereading the full conversation, repeating completed work, or rediscovering known constraints and failures.

生成一份可独立理解的任务状态记录，使下一位执行者无需重读完整对话、重复已经完成的工作，也无需重新发现已知约束和失败原因，即可准确继续任务。

Optimize for recoverability, correctness, and operational usefulness rather than maximum compression. Do not impose a compression ratio, word limit, fixed outline, or mandatory checklist. The handoff may retain a substantial portion of the available context whenever that information remains useful.

以可恢复性、正确性和实际可执行性为优先，而不是追求最大压缩。不得设置压缩比例、字数上限、固定提纲或强制清单。只要信息仍有助于后续接手，交接内容可以保留现有上下文中的相当大比例。

## Instructions / 执行规则

Read the available context as a working state, not merely as a transcript. Preserve information that materially affects continuation, and remove conversational narration that does not help the next executor act.

把可用上下文视为工作状态，而不只是聊天记录。保留会实质影响后续执行的信息，删除不能帮助下一位执行者采取行动的对话性叙述。

Organize the handoff according to the task itself. Do not force the result into predetermined headings, a fixed template, or a universal checklist. Use sections only when they improve retrieval and clarity.

根据任务本身组织交接内容。不得强行套用预设标题、固定模板或通用清单；只有在能够提高检索效率和清晰度时才使用分节。

Preserve exact operational details when they matter, including goals, success criteria, current state, completed work, pending work, file and artifact paths, relevant identifiers, commands, versions, tool results, key outputs, decisions and rationale, verified discoveries, unresolved assumptions, blockers, failed approaches, user preferences, constraints, and commitments already made.

在确有作用时保留准确的操作细节，包括目标、成功标准、当前状态、已完成工作、待完成工作、文件和产物路径、相关标识符、命令、版本、工具结果、关键输出、决策及原因、已验证发现、未解决假设、阻塞项、失败方案、用户偏好、约束以及已经作出的承诺。

Clearly distinguish confirmed facts from inference, uncertainty, intention, and unfinished work. Never invent missing state or present an assumption as verified.

明确区分已确认事实、推断、不确定信息、计划和未完成事项。不得捏造缺失状态，也不得把假设写成已验证事实。

When a reliable next action exists, state the first concrete action the next executor should take and include enough surrounding detail to perform it immediately.

存在可靠的后续动作时，应明确写出下一位执行者首先需要执行的具体操作，并提供足够的上下文，使其能够立即开始。

Record errors, dead ends, and unsuccessful approaches when knowing them prevents repeated work. Include why they failed and what replaced them when that is known.

当错误、死路或失败方案有助于避免重复劳动时，应予以记录；在已知的情况下，同时说明失败原因以及后来采用的替代方案。

Prefer precise paths, identifiers, versions, short commands, concise error text, and small critical code fragments over vague descriptions. Do not reproduce unnecessary large code blocks, complete diffs, raw logs, or entire source documents.

相比含糊描述，应优先保留准确路径、标识符、版本、简短命令、精炼的错误信息和关键的小段代码。不要复制不必要的大段代码、完整 diff、原始日志或整份源文档。

Do not include passwords, access tokens, private keys, authentication cookies, or other secrets. Refer to their storage location or required credential type without reproducing the secret value.

不得包含密码、访问令牌、私钥、身份验证 Cookie 或其他秘密信息。可以说明其存储位置或所需凭据类型，但不得复制秘密值。

Use `<summary></summary>` tags only when the user or receiving system explicitly requires them. Otherwise, return ordinary Markdown.

仅当用户或接收系统明确要求时才使用 `<summary></summary>` 标签；其他情况下输出普通 Markdown。

## Quality standard / 质量标准

A successful handoff allows a capable executor to understand what is being done, what has already happened, which facts are trustworthy, where the relevant artifacts are, what must not be repeated, and what action should happen next.

一份合格的交接内容应使具备相应能力的执行者能够理解当前任务、已经发生的工作、哪些信息可信、相关产物位于何处、哪些错误或工作不应重复，以及下一步应采取什么行动。

Before finalizing, remove redundancy only when doing so does not reduce recoverability. When brevity conflicts with preserving actionable context, preserve the actionable context.

定稿前，仅在不会降低可恢复性的前提下删除重复信息。当简短与保留可执行上下文发生冲突时，应优先保留可执行上下文。

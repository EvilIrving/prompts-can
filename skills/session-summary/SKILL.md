---
name: session-summary
description: Summarize what happened in the current agent conversation as a concise, factual recap. Use when the user asks for a session summary, conversation recap, or notes about completed work. Do not use for an actionable task handoff or durable project memory.
disable-model-invocation: true
allowed-tools: Read
---

# 会话摘要

回答一个问题：**这次会话发生了什么，结果是什么？**

只总结当前对话，不读取无关文件，不修改任何文件。它不是供下一位执行者恢复工作的交接包，也不向 `PROJECT_MEMORY.md` 写入长期知识。

## 输出结构

按实际内容选用以下部分，空部分省略：

```markdown
## Goal

## Key Decisions

## Actions Taken

## Outcome

## Open Items
```

标题语言应与当前会话一致。简单会话可以只写一段，不必强行套用结构。

## 规则

1. 只写实际发生的内容，不补造动机、结果或下一步。
2. 保留理解结果所需的具体信息，例如文件路径、命令、版本和关键错误。
3. 删除寒暄、重复讨论、无结果的探索和原始工具输出。
4. 区分决定、已执行动作、验证结果和仍未解决的问题。
5. 保持简洁，但不能为了压缩而丢失关键事实。
6. 仅返回摘要，不附加解释或行动建议。

## 与相关 Skill 的边界

- 需要让另一位执行者继续当前任务：使用 `task-handoff`。
- 需要把长期有效的项目知识写入文件：使用 `project-memory`。

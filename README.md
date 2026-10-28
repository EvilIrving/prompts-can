<div align="center">

# 技能罐 · Can

像一罐饮料易拉罐：里面装好各类 Agent **Skills**、**提示词**等小工具，拷走或软链，拉开即用。

</div>

## 说明

**Can** 只是比喻——仓库这一「罐」里分格存放习惯与片段。每个目录一个习惯：`SKILL.md` 里写步骤和禁区；宁可单份写透，也不要一张包罗万象的总表。根目录 `AGENTS.md`、`CLAUDE.md`、`.gitignore` 随你维护。没有统一安装入口，按需拷贝或软链。

## Skills

| Skill | 时机 | 作用 |
| :--- | :--- | :--- |
| [`pre-commit`](skills/pre-commit/SKILL.md) | 要提交 | 按 staged diff 生成 Conventional Commits 中文标题，确认后 `git commit`。 |
| [`session-summary`](skills/session-summary/SKILL.md) | 要复盘当前会话 | 简洁、如实地总结这次对话发生了什么。 |
| [`task-handoff`](skills/task-handoff/SKILL.md) | 要换窗口或执行者继续任务 | 保存当前状态、已完成项、待办、阻塞和第一个后续动作。 |
| [`project-memory`](skills/project-memory/SKILL.md) | 要长期记住项目知识 | 将持续有效的决策、约束和经验写入项目根 `PROJECT_MEMORY.md`。 |
| [`inquiry`](skills/inquiry/SKILL.md) | 只想调查或聊清楚 | 只读检查项目并根据证据回答，不修改文件或制定实施计划。 |
| [`icon-generate`](skills/icon-generate/SKILL.md) | 要 Logo / SVG | 读 README 或代码定主题，按偏 Apple 的图标思路出图。 |
| [`book-metadata`](skills/book-metadata/SKILL.md) | 整理 txt 书 | 补 frontmatter、纠年份、改名。 |
| [`brand-writing`](skills/brand-writing/SKILL.md) | 写品牌商业分析 | 将研究或口述打磨成长文和短视频脚本，并优先核查事实。 |
| [`figma-guide`](skills/figma-guide/SKILL.md) | 问 Figma / UI UX / 原型动画 | 以快捷键、批量操作和可扩展结构优先，指导从概念到交付的 Figma 设计。 |

## dstack

[`dstack/`](dstack/README.md) 是独立的一整套严格工程 skill：53 个 skill、23 个 playbook、25 个 principle，改造自 [pstack](https://github.com/cursor/plugins/tree/main/pstack)，去掉了 Grok Bot / Cursor 专有层和按角色配模型的机制，改成任意 harness 通用（pi、Claude Code、Codex、Grok、Cursor）。

整体是一个包，不按上面「一个目录一个习惯」拆开：里面的 skill 互相用相对路径引用（`../onacat-mode/playbooks/`），摊平会全断。安装和使用看 [`dstack/README.md`](dstack/README.md)。

## Prompts

| 文件 | 作用 |
| :--- | :--- |
| [`simple-reply.md`](prompts/simple-reply.md) | 全中文、短、无列表寒暄。 |
| [`hand-drawn.md`](prompts/hand-drawn.md) | 参考图转极简手绘线稿，少细节。 |

## 怎么用

克隆或复制后，把需要的 skill 丢进例如 `~/.claude/skills/<name>/`（以客户端文档为准）；prompt 用 `@` 引用或贴进规则文件。

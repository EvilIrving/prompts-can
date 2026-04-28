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
| [`sessionlog`](skills/sessionlog/SKILL.md) | 收尾或要你记 | 往项目根 `sessionlog.md` 顶上加一段值得留的上下文。 |
| [`summarize-session`](skills/summarize-session/SKILL.md) | 换会话 | 叙事体总结本轮对话，路径和结论写具体。 |
| [`asking`](skills/asking/SKILL.md) | 只想聊清楚 | 只读：不改文件、不跑会写盘的命令。 |
| [`icon-generate`](skills/icon-generate/SKILL.md) | 要 Logo / SVG | 读 README 或代码定主题，按偏 Apple 的图标思路出图。 |
| [`book-metadata`](skills/book-metadata/SKILL.md) | 整理 txt 书 | 补 frontmatter、纠年份、改名。 |

## Prompts

| 文件 | 作用 |
| :--- | :--- |
| [`simple-reply.md`](prompts/simple-reply.md) | 全中文、短、无列表寒暄。 |
| [`hand-drawn.md`](prompts/hand-drawn.md) | 参考图转极简手绘线稿，少细节。 |

## 怎么用

克隆或复制后，把需要的 skill 丢进例如 `~/.claude/skills/<name>/`（以客户端文档为准）；prompt 用 `@` 引用或贴进规则文件。

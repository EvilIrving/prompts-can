# 安装 dstack

本篇将介绍如何安装 dstack 并运行你的首个任务。安装只需复制一个目录，没有任何额外的配置项。

## 安装

dstack 是标准的 Agent Skills 扩展包。每个 skill 都是一个 `SKILL.md` 文件，因此在任何遵循 [Agent Skills 规范](https://agentskills.io/specification) 的 harness（脚手架）中都可以直接加载同一个目录。

| Harness | Skills 存放目录 |
|---|---|
| pi | `~/.agents/skills/` 或某个 pi 依赖包 |
| Claude Code | `~/.claude/skills/` 或 `.claude/skills/` |
| Grok | `~/.grok/skills/` 或 `.grok/skills/` |
| Codex | `~/.codex/skills/` 或 `.codex/skills/` |
| Cursor | `~/.cursor/skills/` 或 `.cursor/skills/` |

一次性安装整个扩展包，并保持本指南可访问：

```bash
git clone https://github.com/<you>/dstack ~/code/dstack
ln -s ~/code/dstack ~/.agents/skills/dstack
```

若你的 harness 不支持递归遍历嵌套目录，可按单个 skill 建立软链接：

```bash
for d in skills/*/; do ln -s "$PWD/$d" ~/.agents/skills/"$(basename "$d")"; done
```

将 Agent 定义复制到对应 harness 的配置目录：

```bash
cp agents/*.md ~/.pi/agent/agents/
```

这里没有多余的初始化 skill，也没有特定模型规则。dstack 不附带各角色的模型绑定配置：subagent 默认继承当前会话的模型。参见 [harnesses.md](../../skills/onacat-mode/references/harnesses.md) 了解各 harness 的 subagent 调用格式，参见 [local-execution.md](../../skills/onacat-mode/references/local-execution.md) 了解当前机器实际具备的执行能力。

## 是否启用自动化验证能力

`/onacat-help` 会检查你的项目是否具备验证应用行为的能力（检查是否存在 `verify-*` skill 或已有 harness）。如果两者都没有，它会提示使用 [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md)。

运行后，它会在本地生成 `.agents/skills/verify-<app>/`，让 Agent 学会像真实用户一样操作你的应用。在交付给你之前，它会先实际运行并证明该 skill 有效。[验证与交付](./06-verify-and-ship.md) 将对此进行深入剖析。

如果你刚接触 dstack，强烈建议这么做。一个能够自我检验成果的 Agent 会持续迭代直至校验通过；而缺乏自检能力的 Agent 则会把每一步的中间产物都丢给你手动核验。在整套指南中，验证 skill 是投资回报率最高的一环。

## 保持成本可控

dstack 会在 subagent 和评审专家组（panel）上消耗额外的 token，这是严谨性所带来的必要开销。若想节省 token：

- 缩减评审专家组名单。名单中的每个角色都会拉起一个独立的 subagent。
- 若你的 harness 允许指定模型，可让子任务运行在开销更低的模型上。
- 将 `/onacat-mode` 留给需要高严谨度的复杂任务。对于细小、直观的代码修改，无需杀鸡用牛刀。

## 运行首个任务

挑选一个真实但相对轻量的小任务，像平常跟同事沟通那样描述需求：

```text
/onacat-mode add a --json flag to this command. text output stays byte-identical. verify both.
```

观察待办任务清单（todo list）。最前面的事项是匹配到的 playbook 所展开的步骤（本 Prompt 对应 Feature 功能开发 playbook）。如果 `/onacat-mode` 跳过了某一步，该步骤仍会保留在清单中并标记 `skip: <原因>`，以便清晰了解省略了哪些动作。

接下来你可以像平时一样进行追问或补充说明。该模式在后续会话中如何保持生效取决于具体的 harness。在 pi 中，skill 采取按需加载：当任务匹配时模型会自动引入，或者你也可以使用 `/skill:onacat-mode` 显式强制加载；其他 harness 则通过各自的斜杠命令加载。最通用的做法是在开启新任务时直接输入 `/onacat-mode`（或对应 harness 的等价命令）并说明目标。

下一篇：[通过 `/onacat-mode` 分发工作](./02-onacat-mode.md)。

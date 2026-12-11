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

每个 harness 的 skills 目录（Cursor 也在内）和它的项目级路径见 [harnesses.md](../../skills/onacat-mode/references/harnesses.md)。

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

## 配置模型

运行 [`/setup-dstack`](../../skills/setup-dstack/SKILL.md)。它会检测当前会话里你能传给 subagent 的模型，问你想要的推理预算（reasoning budget），逐个列出各角色，然后写出配置文件：`~/.agents/dstack-models.md`，或者你的 harness 实际读取的那个路径。

预算决定每个角色跑在什么推理强度上。`unlimited` 把每个角色提到它能到的最高档，最高到 `max`，上限取决于你手上的模型。`large` 跑 `xhigh`，`medium` 跑 `high`，`small` 跑 `medium`，比 `large` 低的每一档都少花 token。默认值 `auto` 不固定任何模型，让每个角色继承会话模型。

只覆盖你在意的部分。配置文件里没有对应行的角色，沿用 skill 的默认值。想把某个角色恢复成默认值，删掉那一行。重跑 `/setup-dstack` 会保留所有模型与默认值不同的角色。默认值变化之后，之前写下的那一行仍然固定着旧默认值，直到你再跑一次 `/setup-dstack`。那次运行会替换它认得出来的旧默认值，并把替换了哪些告诉你，你自己的其他选择不动。它认不出的固定值，要先删掉那一行或者整个文件才能去掉。

把某个角色设成 `inherit-parent` 或 `auto`，就不会给它传模型，subagent 继承父会话的模型。这两个值意思一样，也都不是模型 slug。评审专家组（panel）类的角色，值是列表，每一项跑一个 subagent，列表长度就是专家组的人数。setup 还会为每个 `/swarm` worker 写出默认值，除非某次 race 为每一路都指定了模型。

你的 harness 读取这份配置文件的路径，以及它调用 subagent 的形式，见 [harnesses.md](../../skills/onacat-mode/references/harnesses.md)。[local-execution.md](../../skills/onacat-mode/references/local-execution.md) 讲这台机器实际能做什么。

## 是否启用自动化验证能力

`/onacat-help` 会检查你的项目是否具备验证应用行为的能力（检查是否存在 `verify-*` skill 或已有 harness）。如果两者都没有，它会提示使用 [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md)。

运行后，它会在本地生成 `.agents/skills/verify-<app>/`，让 Agent 学会像真实用户一样操作你的应用。在交付给你之前，它会先实际运行并证明该 skill 有效。[验证与交付](./06-verify-and-ship.md) 将对此进行深入剖析。

如果你刚接触 dstack，强烈建议这么做。一个能够自我检验成果的 Agent 会持续迭代直至校验通过；而缺乏自检能力的 Agent 则会把每一步的中间产物都丢给你手动核验。在整套指南中，验证 skill 是投资回报率最高的一环。

接着 dstack 会问一次，要不要用 [`/create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md) 生成一份形式化验证 skill，项目里已经有了就不再问。测试覆盖的是有人想到要写的那几种情况。形式化验证 skill 在给定范围内逐种情况检查你代码里的一个关键性质，比如「一个 job 不会同时跑两次」。代码里有并发、重试、状态机或者解析器时选「要」——这类地方出 bug 后果重，测试又很少碰到会坏的那种情况。其他情况选「不要」，以后真需要了再跑。[验证与交付](./06-verify-and-ship.md#prove-a-property-with-a-formal-verification-skill) 讲了这件事。

配置完成后新开一个会话。配置文件对新会话生效。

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

观察待办任务清单（todo list）。最前面的事项是匹配到的 playbook 所展开的步骤（本 Prompt 对应 Feature 功能开发 playbook）。

接下来你可以像平时一样进行追问或补充说明。该模式在后续会话中如何保持生效取决于具体的 harness。在 pi 中，skill 采取按需加载：当任务匹配时模型会自动引入，或者你也可以使用 `/skill:onacat-mode` 显式强制加载；其他 harness 则通过各自的斜杠命令加载。最通用的做法是在开启新任务时直接输入 `/onacat-mode`（或对应 harness 的等价命令）并说明目标。

下一篇：[通过 `/onacat-mode` 分发工作](./02-onacat-mode.md)。

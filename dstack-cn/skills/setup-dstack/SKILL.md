---
name: setup-dstack
description: "配置 dstack 每个角色用哪个模型、思考预算设多大。检测你手头能用的模型，写一份对每次会话都生效的规则，覆盖 skill 里的默认值。用于 /setup-dstack、“配置 dstack 模型”、“dstack 预算”，以及更换 dstack 选的模型。"
license: MIT
---

# Setup dstack

写出 dstack 的模型设置，一个角色一个模型：

- **Antigravity：** `~/.agents/dstack-models.md`
- **Cursor：** `~/.cursor/rules/dstack-models.mdc`，一条始终生效的规则。
- **Claude Code：** `~/.claude/rules/dstack-models.md`。Claude Code 会把 `~/.claude/rules/` 下的每个文件加载进新会话。
- **其他所有 harness**（Codex、Pi、OpenCode 等）：`~/.agents/dstack-models.md`。这些 harness 不会自己去读它，所以 dstack 的 skill 在挑模型时会读这个文件。

下文的「设置文件」指你这个 harness 对应的那个文件。在 Claude Code 里，该文件不存在时改读 `~/.agents/dstack-models.md`。

## 步骤

### 1. 检测可用模型

把本次会话里你能传给子代理的 model slug 逐个列出来（Antigravity 的 `invoke_subagent` Model 参数、Cursor 的 `Task`、Claude Code 的 `Agent`、OpenCode 的 `task`、Codex 的 `spawn_agent`）。这才是靠得住的来源。如果你的 harness 还有列出用户模型的命令，优先用它补齐（比如 `opencode models` 或 `pi --list-models`）。一个都检测不出来时，请用户把他能用的 slug 贴过来。没确认可用的真实 slug 一律不写。别名 `inherit-parent` 和 `auto` 始终有效，哪怕它们不是检测出来的 slug。

### 2. 读取当前状态

默认的角色到模型映射，就是下面第 5 步给出的规则形态。设置文件已存在时，读它，把里面的 `# budget` 行和各角色的值当作当前选择；不存在就从这些默认值起步。某行的角色不在第 5 步里，说明它来自已经废弃的角色，删掉这一行。

### 3. 定预算、填映射、确认

**（a）问预算。** 优先用结构化提问工具，不要用自由文本。给出下面这些选项；规则里记了当前预算，就把当前值说出来。没有规则时，说明 `auto` 与 skill 默认值一致。

- `unlimited — max reasoning`
- `large — xhigh reasoning`
- `medium — high reasoning`
- `small — medium reasoning`
- `auto — inherit parent model`

**（b）应用。** 以 skill 默认值构建工作表；重跑时，凡是你改过的角色都按家族、列表或别名（`inherit-parent`、`auto`）保留下来。`inherit-parent` 和 `auto` 的意思是：该角色跑在父对话的模型上，不强制指定子代理模型。

**（c）展示角色并确认。** 逐个角色列出它的模型，把检测集合里没有的真实 slug 标成需要选择。同时列出第 2 步删掉的每一行。问用户是原样接受，还是要改某些角色，选项给检测到的模型加上 `inherit-parent` 和 `auto`。面板类角色（arena runners、architect runners、interrogate reviewers）的值是列表，每个条目跑一个子代理，别名条目也算，所以列表长度决定跑几个。`arena cross-judge pool` 也是列表，但 Arena 的交叉评审只跑一个。

### 4. 校验

写进去的每个真实 slug 都必须在检测集合里。`inherit-parent` 和 `auto` 永远通过。选定的真实 slug 不可用，就停下来重新问。

### 5. 写规则

写出设置文件：一行 `# budget`，带上选定的档位和它对应的思考强度，再加每个角色一行。在 Cursor 里连下面的 frontmatter 一起写，带 `alwaysApply: true`。其他 harness 不写 frontmatter（从第一行 `#` 开始写）。整份文件覆盖写，重跑才幂等。形态如下：

```
# dstack model configuration. One line per role. Delete a line to fall back to the skill default.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit the subagent `model`). Alias entries in a panel list still count toward its fan-out.
# budget: auto (inherit)
feature, refactoring: auto
bug-fix: auto
perf-issue: auto
hillclimb: auto
judgment and prose: inherit-parent
hardest tasks: inherit-parent
how explorer: auto
how explainer: inherit-parent
why investigators: auto
why synthesizer: inherit-parent
reflect tooling: auto
reflect judgment, divergent, synthesizer: inherit-parent
arena runners: inherit-parent, auto
arena cross-judge pool: inherit-parent, auto
swarm workers: auto
architect runners: inherit-parent, auto
interrogate reviewers: inherit-parent, auto
```

### 6. 确认

告诉用户写到了哪个文件。在 Cursor 和 Claude Code 里，它对新会话生效。在其他 harness 里，dstack 的 skill 挑模型时会读 `~/.agents/dstack-models.md`。重跑这个 skill 就会更新它。

### 7. 提议一个验证 skill（可选）

看项目里有没有能驱动真实应用取证的途径（一个 `verify-*` skill，或者现成的 harness）。没有的话提议一次：「要不要一个项目内的验证 skill，让 agent 能像用户那样操作应用、证明改动确实生效？我可以用 /create-verification-skill 生成一个。」用户同意就调用 `/create-verification-skill`；不同意就往下走，不要反复推。

### 8. 提议一个形式化验证 skill（可选）

看项目里是否已经有形式化验证 skill（一个对代码跑模型检查器、证明或其他验证器的项目 skill）。没有的话提议一次：「要不要一个形式化验证 skill，让 agent 能证明代码的某个关键性质在范围内的每种情况下都成立，而不只是测试碰到的那几种？我可以用 /create-formal-verification-skill 生成一个。」用户同意就调用 `/create-formal-verification-skill`；不同意就往下走，不要反复推。

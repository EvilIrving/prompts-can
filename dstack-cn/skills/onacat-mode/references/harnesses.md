# 执行宿主环境适配（Harnesses）

dstack 不绑任何 harness。每个 skill 都遵循 [Agent Skills 规范](https://agentskills.io/specification)，同一份目录在哪儿都能加载。harness 之间只有两处不同：

1. skills 目录放在哪。
2. 子代理怎么唤起，以及它的 agent 定义放在哪。

dstack 里剩下的东西，playbook、principle、写作规矩，各处完全一样。

## Skills 存放目录

| Harness | 个人全局路径 | 项目局部路径 |
|---|---|---|
| pi | `~/.agents/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Grok | `~/.grok/skills/` | `.grok/skills/` |
| Codex | `~/.codex/skills/` | `.codex/skills/` |
| Cursor | `~/.cursor/skills/` | `.cursor/skills/` |

每个 skill 是一个目录，里面放一份 `SKILL.md`。`name` 必须跟目录名一致，只用小写字母、数字和连字符。`description` 是模型加载这个 skill 之前能看到的唯一路由信号，所以要写准。

用复制或者软链接安装：

```bash
# pi, whole pack at once
ln -s /path/to/dstack ~/.agents/skills/dstack

# Claude Code, one skill at a time
for d in /path/to/dstack/skills/*/; do ln -s "$d" ~/.claude/skills/"$(basename "$d")"; done
```

各家客户端对嵌套目录的处理不一样，所以老老实实摆成 `skills/<name>/SKILL.md` 最稳。有些 harness 还会读打包的插件或者包清单，dstack 不需要。

## 子代理机制

playbook 里说的都是“拉起一个子代理”。动词到处一样，调用形状不一样。

| Harness | 机制 | Agent 定义位置 |
|---|---|---|
| pi | 社区扩展。执行 `pi install npm:pi-subagents`，得到一个 `subagent` 工具，支持 single、workflow 和 async 三种模式。这台机器上它实际能做什么，见 [`local-execution.md`](local-execution.md)。 | `~/.pi/agent/agents/*.md`，或者包清单里的 `pi.subagents.agents` |
| Claude Code | `Task` 工具，带 `subagent_type: "<agent-name>"`。 | `~/.claude/agents/*.md` 与 `.claude/agents/*.md` |
| Grok | 原生子代理，由主 agent 唤起。 | Grok 配置里的 agent markdown，跟 skills 放在一起 |
| Codex | 原生子代理。Codex 也会照 skill 或者 `AGENTS.md` 里的委派指令执行。 | agent markdown，跟它的配置放在一起 |
| Cursor | `Task` 工具，带 `subagent_type: "<agent-name>"`。 | `~/.cursor/agents/*.md` 与 `.cursor/agents/*.md` |

把 playbook 的步骤翻成目标 harness 的说法：

- pi，`subagent({ agent: "onacat-agent", task: "..." })`。
- Claude Code 或 Cursor，`Task(subagent_type: "onacat-agent", prompt: "...")`。
- Grok 或 Codex，用 harness 自己的唤起调用，点名 `onacat-agent`。

harness 完全没有子代理能力时，在主会话里就地做完这一步，并在回复里说明。验证照样算数，只是丢了上下文隔离。

## Agent 定义

本仓库的 `agents/` 目录装着 dstack 点名的两个角色：`onacat-agent` 和 `comment-sicko`。它们用通用的 agent frontmatter，`name`、`description`、`tools`，加一段系统提示词正文，pi-subagents、Claude Code 和 Cursor 都认。装到目标 harness 会读的地方：

```bash
cp /path/to/dstack/agents/*.md ~/.pi/agent/agents/
```

## 模型选型（Model choice）

dstack 不配任何模型。子代理继承会话跑的那个模型。harness 允许在唤起时指定模型的地方，不填就是对的。评审小组需要模型多样性时，把各席位分散到你 harness 提供的不同模型家族上；只有一款模型的地方，照样开评审小组，把它当成互相独立的上下文，而不是跨模型交叉验证。

## 本机提供的能力

[`local-execution.md`](local-execution.md) 是量过的契约：三个执行面、每轮一个前台子代理、后台子代理的存活时间、并发上限、worktree 根目录、顶替 CI 的 `gate` 命令，以及替代循环的定时调度。碰上假定某项能力的 playbook 步骤，先读它。

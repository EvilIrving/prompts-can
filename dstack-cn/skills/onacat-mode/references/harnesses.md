# 执行宿主环境适配（Harnesses）

dstack 与底层 harness（测试套件/执行框架）完全解耦。每个 skill 均严格遵循 [Agent Skills 规范](https://agentskills.io/specification)，因此同一份目录可在任何平台直接加载。不同 harness 之间仅存在两处差异：

1. Skills 目录的存放路径。
2. 唤起 subagent（子代理）的具体方式，以及 agent 角色定义文件的存放位置。

dstack 中的其余所有内容——包括 playbook、principle、文字行文纪律——在各平台完全保持一致。

## Skills 存放目录

| Harness | 个人全局路径 | 项目局部路径 |
|---|---|---|
| pi | `~/.agents/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Grok | `~/.grok/skills/` | `.grok/skills/` |
| Codex | `~/.codex/skills/` | `.codex/skills/` |
| Cursor | `~/.cursor/skills/` | `.cursor/skills/` |

每个 skill 均为一个包含 `SKILL.md` 的独立目录。`name` 必须与目录名完全一致，仅使用小写字母、数字和连字符。`description` 是模型在决定加载该 skill 前能看到的唯一路由信号，务必保持精准犀利。

通过复制或软链接完成安装：

```bash
# pi，一次性安装整包
ln -s /path/to/dstack ~/.agents/skills/dstack

# Claude Code，逐个 skill 建立软链接
for d in /path/to/dstack/skills/*/; do ln -s "$d" ~/.claude/skills/"$(basename "$d")"; done
```

不同客户端在是否递归遍历嵌套目录上存在差异，因此保持扁平的 `skills/<name>/SKILL.md` 目录结构是兼容性最好的选择。部分 harness 支持读取打包的插件清单或包描述文件；dstack 无需任何清单即可正常运行。

## Subagent 调度机制

Playbook 中统一使用“拉起 subagent”这一表述。核心意图完全相同，仅调用语法有所区别。

| Harness | 调度机制 | Agent 角色定义位置 |
|---|---|---|
| pi | 社区扩展。执行 `pi install npm:pi-subagents` 提供包含 single、workflow 和 async 模式的 `subagent` 工具。实际能力详见 [`local-execution.md`](local-execution.md)。 | `~/.pi/agent/agents/*.md`，或包清单中的 `pi.subagents.agents` |
| Claude Code | `Task` 工具，传入 `subagent_type: "<agent-name>"`。 | `~/.claude/agents/*.md` 与 `.claude/agents/*.md` |
| Grok | 原生 subagent，直接由主 agent 唤起。 | 存放于 Grok 配置中的 Agent markdown，与 skills 并列 |
| Codex | 原生 subagent。Codex 亦支持响应 skill 或 `AGENTS.md` 中的委派指令。 | 存放于配置目录旁的 Agent markdown |
| Cursor | `Task` 工具，传入 `subagent_type: "<agent-name>"`。 | `~/.cursor/agents/*.md` 与 `.cursor/agents/*.md` |

将 playbook 的步骤转换为目标 harness 对应的具体语法：

- pi：`subagent({ agent: "onacat-agent", task: "..." })`。
- Claude Code 或 Cursor：`Task(subagent_type: "onacat-agent", prompt: "...")`。
- Grok 或 Codex：调用 harness 自带的唤起命令，指定 `onacat-agent`。

若当前 harness 完全缺乏 subagent 能力，在主会话中直接内嵌执行该步骤，并在回复中如实说明。验证依然有效，仅仅失去了上下文隔离的优势。

## Agent 角色定义

本仓库的 `agents/` 目录收录了 dstack 点名的两个核心角色：`onacat-agent` 与 `comment-sicko`。它们采用通用的 agent frontmatter（`name`、`description`、`tools`）配合系统提示词正文，pi-subagents、Claude Code 和 Cursor 均完全兼容支持。将它们安装到目标 harness 扫描的路径下：

```bash
cp /path/to/dstack/agents/*.md ~/.pi/agent/agents/
```

## 模型选型（Model choice）

dstack 本身不锁定任何模型配置。子单元默认直接继承父会话所运行的模型。若某 harness 支持在唤起时指定模型参数，保持不填即可触发默认继承。当评审小组需要模型多样性时，将各席位分散配置到当前 harness 提供的不同模型家族中；若平台仅支持单款模型，依然正常运行评审小组，将其视作完全独立的全新上下文而非多模型交叉校验。

## 本机提供的能力环境

[`local-execution.md`](local-execution.md) 详细列出了实测能力契约：三大执行环境、每轮一个前台子单元、后台子单元的生命周期、并发上限天花板、worktree 根目录、用于替代 CI 的 `gate` 命令，以及用于替代普通循环的定时调度机制。在执行假定具备某项能力的 playbook 步骤前，务必先通读该文件。
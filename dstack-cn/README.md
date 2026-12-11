# dstack

面向编码 agent 的严谨工程 skill 库。欲求其快，先求其深：dstack 助你少写代码，多出精品。

dstack 是 Lauren Tan 所作 [pstack](https://github.com/cursor/plugins/tree/main/pstack) 的跨 harness 分支。它完整保留了核心内容、playbook、principle 以及审查标准，剥离了特定 harness 的专用打包格式。模型配置留着，只是收进一个可移植的文件，不再按 harness 各配一套规则。每个 skill 均遵循 [Agent Skills 规范](https://agentskills.io/specification)，因此同一份目录可直接加载到 pi、Claude Code、Grok、Codex 和 Cursor 中。

## 核心构成

共包含 61 个 skill、22 个 playbook 和 25 项 principle，全部以纯 `SKILL.md` 文件呈现。

- **Playbook**（行动手册）：内置于 `onacat-mode` 中的分步清单，涵盖排查、bug 修复、性能调优、新特性研发、重构、原型验证、视觉对齐、评测、看护、发布交付、过夜自动执行等场景，沉淀了系统化的工作方法。
- **Principle**（准则）：单条规则形式的 skill，涵盖偷懒协议、领域建模、类型系统纪律、实证有效性、测试行为而非实现细节等。`onacat-mode` 会按需引用它们，你也可以单独调用。
- **Skill**（日常动词能力）：常用动作集合，如 `how`、`why`、`architect`、`arena`、`swarm`、`interrogate`、`tdd`、`no-comments`、`unslop`、`reflect`、`correct` 等。

核心入口是 `onacat-mode`。它读取你的需求，匹配合适的 playbook，将步骤提取并转换为任务清单（todo list），并在各阶段按需调度其他 skill。如果不确定选哪个，使用 `onacat-help` 咨询：“适合用哪个 skill？”。

## 相比 pstack 的调整

- **包名变更**：由 `pstack` 更名为 `dstack`。角色名 `onacat-mode`、`onacat-help`、`onacat-agent` 原样沿用，没有改动。
- **精简打包**：移除了 Grok Bot 与 Cursor 专有打包配置（包括插件清单文件、插件市场条目、`make-bot-ui` 及 Slack 自动化组件）。
- **重写模型配置**：dstack 只保留一个配置文件 [`dstack-models.md`](dstack-models.md)，由 [`setup-dstack`](skills/setup-dstack/SKILL.md) 写出，每个角色一行，另加一个推理预算。没有硬编码的模型 slug：文件里没写的角色，或者写成 `inherit-parent`、`auto` 的角色，都跑在会话模型上。
- **解耦 harness 引用**：所有委派说明均改为“使用宿主 harness 提供的 subagent 机制”，各 harness 的具体调用格式见 [`skills/onacat-mode/references/harnesses.md`](skills/onacat-mode/references/harnesses.md)。
- **规范 frontmatter**：统一缩减为规范的便携字段：`name`、`description` 和 `license`。
- **精简适配层**：移除了 Cursor 专属路由字段（如 `paths`、`icon`、`color`）、Claude Code 适配文档及生成的 harness 目录树。所有 harness 差异统一整合进单一参考文件，不再为每个环境维护一套适配器。

## 安装指南

将 `skills/` 目录复制或建立软链接（symlink）到对应 harness 的查找路径：

| Harness | Skills 目标目录 |
|---|---|
| pi | `~/.agents/skills/` |
| Claude Code | `~/.claude/skills/` |
| Grok | `~/.grok/skills/` |
| Codex | `~/.codex/skills/` |
| Cursor | `~/.cursor/skills/` 或 `.cursor/skills/` |

每个 harness 的 skills 目录（Cursor 也在内）和它的项目级路径见 [harnesses.md](skills/onacat-mode/references/harnesses.md)。

整体打包引入，保持完整指南与 agent 定义可用：

```bash
ln -s "$PWD" ~/.agents/skills/dstack
```

若 harness 不支持递归遍历嵌套目录，可按单个 skill 分别建立软链接：

```bash
for d in skills/*/; do ln -s "$PWD/$d" ~/.agents/skills/"$(basename "$d")"; done
```

用于 subagent 扩展（如 pi）的 agent 描述文件：

```bash
cp agents/*.md ~/.pi/agent/agents/
```

`package.json` 也带有 pi manifest 清单，因此执行 `pi install ./path/to/dstack` 同样有效。各 harness 的 subagent 具体调用格式参见 [harnesses.md](skills/onacat-mode/references/harnesses.md)。

## 使用方法

推荐所有非简单任务均以 mode 启动：

```text
/onacat-mode this pr has a subtle bug where the scroll drifts every 750ms even when idle. repro first, then fix and verify.
```

`onacat-mode` 会自动匹配最适 playbook 并驱动执行。对于其他明确场景，可直接指定 skill 名称，例如 `how`、`why`、`architect`、`tdd`、`no-comments`、`reflect`。若不确定，随时发起询问：

```text
/onacat-help which skill should I use to review this branch?
```

## 使用指南

`docs/guide/` 完整演示了从环境安装、提示词编写到最终验证与过夜运行的全流程任务实操。请从 [`docs/guide/README.md`](docs/guide/README.md) 开始阅读。

## 目录布局

```text
skills/onacat-mode/       the router: playbooks/, references/, scripts/
skills/onacat-help/       the question router
skills/<name>/SKILL.md    the standing verbs
skills/principle-*/       the twenty-five principles
agents/                   onacat-agent, comment-sicko, for the subagent extension
docs/guide/               the guide
```

## 致谢与许可证

本项目由 Lauren Tan 的 pstack 派生。采用 MIT 许可证，详见 [LICENSE](LICENSE)。

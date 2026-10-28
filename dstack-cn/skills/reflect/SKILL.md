---
name: reflect
description: "在当前对话记录上并发唤起三位审查 subagent，提炼沉淀经验教训，并将每项沉淀精准路由到现有 skill 的具体修改中。当用户要求 reflect 时调用。"
license: MIT
---

# 经验复盘（Reflect）

深入挖掘当前对话，提炼出可持久化留存的经验教训，随后将其转化为对具体 skill 的针对性修订。

当用户输入“reflect”或“/reflect”时调用。若对话内容过于琐碎、脱离主题，或原本就已被现有 skill 完整覆盖且主 agent 已经严格遵守执行，则跳过此流程。孤立的一次性特例不配称为经验教训。

## 1. 定位当前活跃对话记录

在散播任务前，先在系统提示词指明的 workspace 会话存储区中找到本场对话的记录文件。切勿跨路径查找 `other workspaces' transcripts */`，以免越过 workspace 边界触碰其他项目的私有对话。

```bash
ls -t <transcripts>/*.jsonl <transcripts>/*/*.jsonl <transcripts>/*/subagents/*.jsonl 2>/dev/null | head -10
```

该命令覆盖了旧版扁平结构（`<id>.jsonl`）、当前嵌套结构（`<id>/<id>.jsonl`）以及 subagent 结构（`<parent>/subagents/<child>.jsonl`）。读取每个候选文件的第一行 JSONL 数据，匹配其 `message.content[0].text` 中包含当前对话首条用户提示词的文件。若均未匹配到，则改传当前会话的精炼摘要。

## 2. 并发唤起三位审查单元

在单次工作流中调用 `runs.all`，并发启动三个具备写入权限、角色为 `agent: general-purpose` 的子单元。在同一轮对话中发起第二次前台 `subagent` 调用会被系统拒绝，因此必须通过脚本调度实现并发。审查单元需要借助 MCP 工具反查对话记录中提及的工单、即时通讯讨论串以及可观测性 trace 追踪，而只读模式会直接剥离 MCP 权限。

| 审查视角 | 提示词模板 |
|---|---|
| Judgment（决策判断） | `references/judgment-reviewer.md` |
| Tooling（工具链路） | `references/tooling-reviewer.md` |
| Divergent（发散挑战） | `references/divergent-reviewer.md` |

原样逐字传递各模板，仅在标注处替换为真实对话记录路径或会话摘要。审查单元在 `subagent` 响应体中返回各自的发现结论。

## 3. 综合汇总裁决（Synthesize）

## 4. 结构性防线检验

对于已被采纳（Accepted）的条目，若能够通过 lint 规则、自动化脚本、元数据标识或运行时拦截更可靠地强制落实，一律转移至待办积压（Backlog）。遵循 **encode-lessons-in-structure** principle skill。

## 5. 落地执行修改

向用户完整呈现实体裁决器产出的 Accepted / Rejected / Backlog 三张清单，在动手应用任何 Accepted 改动前，必须等待用户的显式批准。由用户勾选采纳子集并可纠偏路由去向。Skill 的规则改动会实质影响组织内未来的所有 agent，绝不允许擅自自动应用。

将每个 Backlog 条目直接提交至团队的研发效能工单或需求池中，无需等待批准。唯有 Accepted 清单需要等待审批确认。

严禁直接编辑 `plugins/cache/` 下的缓存文件。审批前向用户展示其目标路径（`.cursor/skills/<skill>/` 或 `~/.cursor/skills/<skill>/`）。审批通过后，将对应的 skill 文件夹复制到该目标路径下并就地编辑副本。严禁在此处直接发起 PR 或 push 推送。

严格遵守每条获批规则指定的路由方式（Routing）：

- 针对现有 skill 的琐碎微调（单行列表项、收紧语句、纠正过时事实）：由父 agent 直接就地修改。
- 针对现有 skill 的实质性大改（新增章节、增加新模式表、超过约 10 行的变动）：移交给 skill 编写流程，执行起草 / 测试 / 迭代闭环。
- `tune description: <skill path>`（skill 已经存在但原本该触发时却未触发）：移交给 skill 编写流程，执行描述优化循环。
- `new skill via create-skill: <kebab-name>`：将新建任务移交给 skill 编写流程，切勿临时草率自造结构。

若当前环境配备了 SKILL.md 校验工具，在宣布完成前对修改过的每一个 skill 运行校验。

## 6. 向用户汇总汇报

以无前戏套话的简要清单形式呈现：

- 已应用的修改：`<skill path>`。每项一行说明变动内容。
- 新创建的 skill：`<skill path>`。每项一行（极罕见）。
- 提交至研发效能工具的 Backlog：`<issue title>`（`<tags>`）。每项一行。
- 舍弃的内容：每项一行列出裁决器否决的发现及其驳回原因。
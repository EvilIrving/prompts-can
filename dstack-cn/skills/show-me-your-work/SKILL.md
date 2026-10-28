---
name: show-me-your-work
description: "为长周期运行或无人值守任务维护一套便于审查的决策追踪记录：单份 TSV 日志，每项决策记录一行（做什么、为什么、事实证据、实际结果）。默认本地留存；唯有在评审人需要以此追踪记录建立对成果的信任时，才 commit 入库。适用于 /show-me-your-work、长效自主运行或多阶段任务，或用户离线以便事后审查的工作。"
license: MIT
---

# Show me your work

维护一份单一的权威日志。

## 文件格式

单一 TSV 文件，每项决策记录一行。每个单元格保持单行文本。事实证据是指针链接，严禁写成散文段落。

复制 `references/decision-log-template.tsv`（表头行）开启一份干净日志。各列定义：

- **ts**：ISO8601 格式时间戳。
- **phase**：所属阶段或具体工作流。
- **decision**：做出了何种选择或动作，单行简述。
- **why**：大白话讲清技术原由。若受某项原则驱动，通俗直述，不堆砌黑话术语。
- **evidence**：证实该决策的链接或路径：commit SHA、PR 编号、`file:line`，或产物/trace/截图文件路径。严禁写成大段文字。
- **result**：执行结果或断言状态：`tests green`、`reverted`、`pixel-diff 0`、`INCONCLUSIVE`、`open`。

示例展示，行文平实直白，使评审人一眼即可看透：

```
ts	phase	decision	why	evidence	result
2026-05-24T09:02:00Z	frame	counted the work first, about 100 components and roughly 75 hours	wanted to know the size before starting a long run	commit 3a9f1c2	found 5 things to sort out before starting
2026-05-24T09:40:00Z	harness	took screenshots of the old version before changing anything	so we can compare old against new and catch any visual change	scripts/snapshot.sh, baseline/	saved 120 reference screenshots
2026-05-24T11:15:00Z	widget	moved the widget styles over without changing how it looks	keep the change small and the result identical	commit 7c21e0a, pixel-diff 0	looks identical, tests pass
2026-05-24T12:30:00Z	widget	threw out a helper's work because its screenshots were blank	checked the real files instead of trusting its summary	worktree reset	reverted, tightened the instructions for next time
```

## 记录日志行

像向队友同步工作一样书写每条记录。通俗词汇、具体动作，拒绝 AI 味或抽象黑话（**unslop** skill 同样适用于日志文本）。

使用辅助脚本 `scripts/log.sh <logfile> <phase> <decision> <why> <evidence> <result>`。它会自动打上 `ts` 时间戳、首次使用时自动生成表头、剔除异常的制表符与换行符，并对任何以 `=`、`+`、`-` 或 `@` 开头的单元格内容自动加上单引号前缀。使用原生的 `printf` 追加行同样可行，但如果单元格内容来自生成文本或用户输入，必须注意防范上述特殊前缀字符。

记录关键决策点与核心检查点，不要记录每一个细碎动作：做出的方案分叉抉择、带有验证结果的已完成单元、发生的技术转向或回退及其触发原因、暴露的阻塞项、修复的 gate。对于循环任务，每次迭代记录一行。略过琐碎和显而易见之理。

一次运行（run）是指单个 agent 会话，包括其后续交互轮次及任何摘要总结。会话接手、替换继任 agent 或开启新对话，均代表开启一次新运行。当一次运行向已有内容的日志中追加记录时，其首行 phase 填入 `start`；在另一个运行的 `start` 行之后记录的首行亦同此理。因此，在后续轮次中重返日志的运行，首先读取日志末尾几行，检查自上次以来是否有其他运行写入过内容。`start` 行需指明此前非本运行写入的各行的 `ts` 时间范围，其 evidence 注明当前运行的标识（如 agent ID）。phase 字段除此情况外绝不使用 `start`。

## 文件落盘位置

默认情况下，该日志属于工作临时产物，不 commit 入库。保存在工作目录下的 `decisions.tsv`，或在多个任务并发推进时保存在 `.audit/<task-slug>.tsv`，将其排除在 git 版本控制之外。

唯有当任务影响重大、评审人确实需要该追踪链路来建立对最终成果的信任时，才将其 commit 入库。

## 核心准则

- 仅允许追加（Append-only）。决策有误时，追加一条新记录予以替代，严禁篡改或删除历史记录。
- 优先引用已 commit 脚本产出的证据，而非临时拼凑的手工一次性结果（遵循 **encode-lessons-in-structure** principle skill）。

## 对照对话记录审计日志

在运行收尾、交付成果前，核验日志是否句句属实。查阅当前活跃 workspace 路径下的本轮对话记录（系统提示词指明了该路径）。切勿跨路径查找 `other workspaces' transcripts */`，以免越界触碰无关的私有对话。对照实际发生的事实逐行核对本次运行追加的记录。各连续记录区间均始于本运行的某条 `start` 行（若本运行创建了日志则始于第一行），并终于其他运行的下一条 `start` 行：

- 确认每行记录均对应真实的决策或动作。
- 确认每行记录的证据指针均能正常解析，且确凿反映了该行声称的内容。
- 若某处实质影响了方案演进的分叉选择、技术转向或放弃的路径未被记录，属于日志遗漏，立即补齐。

校准日志，绝不粉饰过程。审计过程严禁编辑或删除既有行，哪怕是虚构的行亦然。当某行记录既未对应真实决策也未对应真实动作、或其陈述与证据有误时，追加一条新记录覆盖纠偏，陈述实际发生的事实并附带可正常解析的有效指针。本次审计不检查本运行区间之外的其他行；若本运行自身的成果证实外部某行有误，按常规错误决策追加记录覆盖即可。

## 多模型交叉审查决策追踪

在最终交付前，拉起一名运行在与执行编写模型完全不同的模型家族上的 subagent。自我审查不能代替交叉复核。该 subagent 负责通读审计追踪日志以及实际运行对话记录，指出值得用户重点关注的异常信号。这不是重做一遍工作，而是排查不当或高危的隐患。参照 **onacat-mode** skill 的 Subagents 章节，为具体工作选择匹配的 subagent 推理深度以及快速或标准速率。

- 证据薄弱或完全缺乏事实证据支撑的已记录决策。
- 在对话记录中被跳过、或缺乏实据却口头宣称通过的验证环节。
- 事后复盘显得极具风险的抉择（过早下结论、范围失控膨胀、掩盖表象漏洞）。
- 用户在粗略快速浏览时容易漏掉的盲区。

凡产出追踪日志的运行，其最终回复均以“Attention（重点关注）”章节收尾。开头独立成行注明审查员所用模型（`reviewed by <model>`），随后逐一列出指向具体日志行或具体交互瞬间的警示项。“无警示项（No flags）”是合法的有效内容；但模型名称不能省去。

## 审查追踪记录

自顶向下通读，沿着证据指针抽查核验。GitHub 会将已 commit 的 TSV 文件自动渲染为美观表格。在终端中执行 `column -s$'\t' -t decisions.tsv` 即可对齐查看。

## 与其他 Skill 组合

其他 skill 统一将决策追踪链路路由至此处，无需各自另起炉灶。直接按名引用本 skill，交由本规范统一管理格式，无需复述各列定义。
# 修改代码前先理解代码

在未充分理解代码前盲目修改，是引入隐蔽回归缺陷的根源，对 Agent 如此，对人类开发者亦然。Agent 的失误通常源于两类原因：一是误读了你的需求，二是在缺乏必要上下文的情况下盲目干活。[Prompt 中该包含什么](./02-onacat-mode.md#prompt-中该包含什么) 解决了前者，本篇则着力解决后者。

dstack 提供了四种切入途径：`/how` 解释当前代码的实际逻辑；`/why` 发掘代码之所以设计成这般形态的历史背景；`/teach` 将两者融合成结构化的通俗讲解；`/recall` 帮你重新唤醒近期关于某主题的上下文。每个工具都会促使 Agent 用可核验的语言解释自身逻辑。这也是你在面对一个可能比你更熟悉细节代码的 Agent 时，进行有效监督的关键手段。

![侦探手持放大镜研究机器蓝图，身旁的机器人搬运着卷宗；她身后的证据看板在 /how 与 /why 下串联起线索。](./images/understanding.jpg)

## 从只读调查开始

当问题根因尚不明确时，优先要求输出调查发现，而非直接给出修复方案：

```text
/onacat-mode investigate why background jobs time out every few hours. give me what we know, what data you used, and your best hypotheses. don't change any code yet.
```

"don't change any code yet"（暂不修改任何代码）会将任务路由至 [Investigation playbook](../../skills/onacat-mode/playbooks/investigation.md)。它会调用 `/how`，若涉及动因疑问则追加 `/why`，最终返回一份附带引用的详细解读。若面临方案选择，它会给出带有权衡对比表的选型建议。要求说明“使用了哪些数据”会倒逼 Agent 将客观事实与主观推断严格区分。一旦调查结果锁定了修复方向，再将修复作为一个新任务启动。

## 用 `/how` 梳理运行机制

```text
/how do we dedupe notifications? is there an n+1 when we look up subscribers?
```

直接提出你真正关心的具体疑问。[`/how`](../../skills/how/SKILL.md) 会通读代码，以资深工程师带你熟悉子系统的水准给出解答，剖析运行时调用流、核心类型定义及非显而易见的细节。对于庞大的子系统，它会先派出 2 到 4 个只读探索者进行摸排；对于聚焦的单一问题，它会直接阅读并清晰解释。

## 用 `/why` 溯源历史背景

```text
/why was the retry limit set to five? does the reason still hold?
```

[`/why`](../../skills/why/SKILL.md) 从版本控制历史切入，随后并行查询你的 MCP 所对接的全部证据库（工单系统、长篇文档、团队聊天、可观测平台、错误追踪、数仓分析等）。生成的报告包含完整引用，将直接证据与主观推断清晰分离；在记录有限时会审慎标注“似乎（appears to）”。未检索到记录也会明确上报，因为“从未有人记录过原因”本身也是一种明确的事实。

两者结合非常自然。当你怀疑混乱的现状源于陈旧历史包袱时，`do why first then how`（先查 why 再查 how）是一条绝佳的指令。

## 用 `/teach` 彻底搞懂细节

```text
/teach me how this PR changes retries. convince me it fixes the cause and not the symptom.
```

[`/teach`](../../skills/teach/SKILL.md) 适用于简单的摘要不足以让你信服的场景。它会串联 `/how` 与 `/why`（针对小变更可能仅调用其一），将调查所得编织成通俗易懂的讲解，并辅以逐步递进的图表。“说服我（convince me）”这种提问角度非常实用，它将枯燥的代码导读变成了可推敲、可辩驳的论证过程。

它同样适用于推敲 Agent 自身的决策：

```text
/teach me why you implemented it this way and not with a queue. what did you trade off, and why?
```

教学相长。必须解释自身逻辑的 Agent 会被倒逼深入阅读代码并以证据支撑每项主张，而不是盲目自信地敷衍过去。

## 用 `/recall` 重建自身上下文

```text
/recall catch me up on the export work from last week
```

[`/recall`](../../skills/recall/SKILL.md) 会梳理你近期的聊天记录以及共享协作资产（工单、先前的修复记录、仍在线上触发的报错），汇总当前进展与后续计划。新开启的会话往往缺少你以往讨论的背景，因此在接续旧主题前先运行 recall 导入记忆，随后再输入新要求：

```text
/recall my work on the virtualized list from yesterday, then read this bug report.
```

若目标是精确恢复某个具体会话，应采用下文的会话断点接续（Session pickup）playbook，而非 `/recall`。

## 用 Session pickup 接管遗留工作

当另一个 Agent（或是上周的你自己）留下了未完成的分支时：

```text
/onacat-mode take over this branch. read the decision log, figure out what's done, and continue from there. don't redo finished work.
```

[Session pickup playbook](../../skills/onacat-mode/playbooks/session-pickup.md) 将先前的记录视为权威依据。它会重构分支状态与决策树，指明接续断点，并对照最初目标核对继承而来的各项结论，避免从零盲目重复推导。

**避坑指南**：不要因为“Agent 反正会去读代码”就跳过本篇介绍的 skill。没有建立运行模型的 Agent 往往会在看到的第一个可疑点上打补丁来治标。先跑 `/how` 永远比排查二次引入的缺陷更划算。

下一篇：[设计变更方案](./04-design.md)。

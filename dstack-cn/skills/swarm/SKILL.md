---
name: swarm
description: "并发散播 N 个 worker 执行单元、收集汇总所有输出，并交付单一综合报告。适用于 /swarm、'swarm this'，或执行并发覆盖矩阵、多路竞速、压力防线检验及探索空间切分。"
license: MIT
---

# Swarm

## 起步

在启动任何操作前，先建待办清单，每个阶段对应一项：

1. Frame（界定目标与形式）
2. Fan out（并行散播）
3. Aggregate（汇聚整合）
4. Report（交付汇报）

## Phase A: 界定目标与形式（Frame）

1. 明确完成判定断言，以及 swarm 最终必须返回的产物或报告。
2. 选定并发形式。拆分为切片矩阵、针对完全相同任务派发 N 个 worker 展开竞速，或两者结合。对于竞速或混合形式，在启动前先声明评判规则：`first pass`（首个通过者胜）、`rank all`（全量排名）或 `best-of`（选出最优）。
3. 从 **setup-dstack** 写的那份设置文件里 `swarm workers` 那一行选 worker 模型（`~/.agents/dstack-models.md`，各家路径见那个 skill）。没有设置文件，或者那一行是 `inherit-parent` / `auto`，worker 就继承会话模型，模型参数干脆不传。模型竞速的话，先把每一组的模型定下来。按 **onacat-mode** skill 的 Subagents 章节给每个子代理定推理档位。
4. 涉及文件写入时，为每个 worker 分配专属的可写输出路径。当 worker 负责验证或测量具体 commit 时，每份任务说明均需指明确切的 commit SHA。性能测量任务还需指明测量方法（采样次数、单次样本定义、执行顺序），worker 需在结果中如实记录这两项数据。

## Phase B: 并行散播（Fan out）

在单一工作流脚本里后台拉起全部 N 个 worker，跑在步骤 3 定的 worker 模型上。只有当 worker 需要用到用户电脑上的东西时，才给它本地环境。参见 [`references/harnesses.md`](../onacat-mode/references/harnesses.md) 与 [`references/local-execution.md`](../onacat-mode/references/local-execution.md)。

当 worker 必须基于特定的非默认已推送分支起步时，在其启动说明中显式指定该分支。

每份任务说明必须完全独立自洽：包含最终目标、任务范围、确切负责的切片或竞速组别、验证方式，以及需要汇报的内容。汇报统一使用 `PASS`、`ISSUES` 或 `BLOCKED` 并附带确凿证据。能够证明缺陷存在的 worker 汇报 `ISSUES` 并列出其所能证实的所有问题，严禁只报第一个。

若某个 worker 意外掉线退出，以 N-1 个结果继续推进并注明掉队情况。

## Phase C: 汇聚整合（Aggregate）

读取各单元的最终输出。剔除未按要求记录 commit SHA 与测量方法的结果，并重新派发该 worker 一次。若第二次依然缺失，记为数据盲区（gap）。数据盲区绝不能视作验证通过。针对覆盖矩阵任务，每个预定切片都必须取得结果。针对竞速任务，严格依照预先声明的评判规则进行筛选（首个通过、全量排名或选出最优）。严禁整段机械粘贴 worker 的原始输出。

## Phase D: 交付汇报（Report）

在对话中返回一份汇总报告：包含结果汇总表格、问题的单行说明、盲区或掉队记录，以及涉及竞速时所采用的评判规则。
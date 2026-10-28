---
name: architect
description: "在编码前勾勒类型、签名与模块结构，并在后续实现过程中持续跟进。适用于 /architect、'architect this'、'design this'，或直接写代码容易定错架构的复杂任务。"
license: MIT
---

# Architect

先用 `not implemented` 函数体与伪代码勾勒类型、函数签名、类形态及模块边界。融合多个模型视角的方案后，对照选定的设计草图填充代码。

## 起步

开始前先建待办清单，每个阶段对应一项：

1. Ground（摸清现状）
2. Sketch（设计草图）
3. Agree（确认方案）
4. Implement（落地实现）
5. Scrap（推倒重来）

## Phase A: 摸清现状（Ground the problem）

建立新代码涉及各系统的真实认知模型。在相关子系统上运行 **how** skill（技能）。只列出文件名不算摸清。按 `how` 的要求产出架构说明。若该设计重新划分所有权或分层，还要对现有架构运行 **why** skill，让设计原由成为硬约束，而非主观臆测。

仅当任务纯属全新开发、无需集成任何周边系统时，才跳过 Phase A。

## Phase B: 设计草图（Sketch）

运行 **arena** skill，输入设计草图任务和 Phase A 梳理出的产物。把 `references/runner-prompt.md` 传给各 runner 作为提示词。

推敲两套方案。进入融合前必须至少产出两套结构迥异的候选方案，哪怕第一套看起来已经够用。这是 **exhaust-the-design-space** principle（原则）skill 的具体落地。方案之间必须是整体架构形态的差异，不能只是局部修补。

融合前对照 [`references/design-red-flags.md`](references/design-red-flags.md) 筛查每个方案。假设下一位维护者是个 agent，只看打开的文件，照抄最近的示例，走通编译的最短路径。优先选择“仅看单文件觉得对、放眼全仓库同样合理”的设计。

按接口深度对比可行方案。优先选择用更小、更简明的外部接口隐藏更多复杂度的设计。强大的接口能把能力聚合而非分散到各层，从而保持调用链短捷。

Arena 返回一份综合设计方案包。其中的融合决策填入设计决策记录的“融合决策（Synthesis decision）”部分。

## Phase C: 确认方案（可选）

默认行为：直接采用融合后的设计推进实现，无需人工设卡。

当调用方明确要求：“/architect with checkpoint”、“stop and show me before implementing”或类似指示时，才开启检查点。此时展示融合方案并暂停等待确认。

无论哪种方式，融合方案都可以作为独立 commit（提交）产出，对应 **foundational-thinking** principle skill 中的“脚手架优先”模式。填充逻辑时出现计划内、范围受控的破坏性变更属于正常现象，符合 **outcome-oriented-execution** principle skill。实现前若要对设计进行对抗性检验，对融合后的草图运行 **interrogate** skill。

如果人工提出架构质疑（无论在检查点还是事后），将其视作 Phase A 的新证据。重新摸清现状并在写更多代码前重跑 Phase B。

## Phase D: 对照草图实现

将 `not implemented` 替换成真实代码，伪代码替换成业务逻辑。融合后的设计草图就是契约。偏离草图是需要暴露的信号，不要默默吞下摩擦。如果某个函数需要草图未预料到的参数，应审视草图是否有误、需求是否遗漏，还是当前实现越界了。

## Phase E: 架构错误时推倒重来

若实现过程不断产生草图无法容纳的阻力，直接废弃草图。不要在错误设计上打补丁，遵守 **redesign-from-first-principles** 和 **fix-root-causes** principle skill。

这类信号体现为*规律*，不是个别偶发点。典型征兆：

- 不相干的代码中反复出现同一种规避手段。
- 多个毫无关联的边界用例都需要打特殊分支。
- 类型必须借助后门（`any`、强制类型转换、实际上必有却设为可选的字段）才能通过编译。
- 草图明明注明状态非共享，代码里却本能地“需要加锁”。
- 调用方必须熟知抽象内部实现细节才能正常调用。
- 实现过程中出现两处及以上形态相同的 Phase D 偏离。

依靠工程判断。少数边缘用例不代表架构全盘失败。有些问题本身确实复杂，数据层面的复杂度不等于设计层面的复杂度。

推倒重来时：

1. 对已构建内容重跑 **how** skill。
2. 假定新约束从第一天起就存在，按 redesign-from-first-principles 重新设计。
3. 遵循 **subtract-before-you-add** principle skill，先做减法再做加法。新草图在膨胀前应比旧草图更小。
4. 返回 Phase B 重跑 arena。

## 输出产物

先写调用方用法，再据此推导类型草图。小改动输出包含新类型和签名的单个文件。大改动输出模块架构图与类型定义。同时附带设计原由文档，结构参照 `references/rationale-template.md`，包含用法草图和融合决策。
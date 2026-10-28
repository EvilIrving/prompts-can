---
name: figure-it-out
description: "当没有现成适用的 playbook 时，专门设计一套可审计的运行流程：涵盖大型迁移、复杂的跨多模块改动，或在人类离开后进行异步评审的任务。根据任务自适应调整严谨度、执行假设验证循环，并全程记录决策日志。适用于 /figure-it-out 或 'figure it out'。"
license: MIT
---

# Figure it out

当任务无法匹配任何现成的 playbook（运行剧本）时，针对该任务设计一套。写代码之前交付的第一项产物是工作流本身：一系列按任务自适应调整严谨度的阶段编排，遵循科学实证方法，并留下可供人类事后离线审计的决策追踪链路。

## 起步

创建待办清单，第一项是阅读 **onacat-mode** skill 的 Principles 章节。随后将下列各阶段添加为待办事项。

## Phase A: 界定问题与标准（Frame）

先摸清现状，再落地 commit（提交）。在清晰陈述下列内容前，切勿草率开始执行：

- 用可证伪的断言明确“完成”的定义（遵循 **prove-it-works** principle skill）。
- 量化任务范围：粗略的工作单元划分与工作量，以及摸底过程中暴露的阻塞点。
- 设定严谨度级别，原则上从严。不可逆决策（单向门）与高 blast radius（爆炸半径）的任务配置更高严谨度；可逆且影响有限的步骤配置较低严谨度。严谨度体现在具体的 gate（卡点/关卡）与证据产物上，而非口头上的“多注意”。

在投入长时间运行前，向用户展示框架界定与核心权衡。可逆工作可直接推进（遵循 **never-block-on-the-human** principle skill），但长达数小时的任务必须设立一处人工确认检查点。

## Phase B: 设计工作流

将任务拆解为原子化、可独立合入的单元。按“风险最高、未知最多优先”的原则排期。脚手架搭建与验证防线必须先于业务功能开发（遵循 **foundational-thinking** principle skill）。

- 先于业务代码搭建验证 harness（测试套件/执行框架），从变更前的状态捕获 baseline（基线），使校验逻辑呈现为“旧值 vs 新值”。
- 涉及不可逆的重大架构决策时，运行 **architect** skill（内部调用 **arena**）。若属于实现形态已明确的机械性操作，直接跳过。对已敲定的设计再跑一次 arena 属于过度工程（遵循 **laziness-protocol** principle skill）。
- 决定哪些环节并行散播。仅在系统接缝处进行并行，并为每个执行单元分配专属的 worktree（工作区）或分支（遵循 **separate-before-serializing-shared-state** principle skill）。避免过度并发。参照 **onacat-mode** skill 的 Subagents 章节，为每个 subagent（子代理）挑选匹配的推理深度以及快速或标准速率。
- 完整写下设计好的阶段清单。该清单就是供人类评审的依据。

随后执行设计。将具体步骤作为待办项插入到 Phase C 与 Phase D 之间。在 Phase C 的循环规范下推进每一步，并穿插记录 Phase D 日志：每完成一步即追加一行，严禁拖到最后集中补录。

## Phase C: 循环验证推进

每个单元都是一次实验。提出假设、做出最小改动、在真实产物上对照断言进行测量、有进展则保留、未达预期则回退。遵循 **sequence-verifiable-units** principle skill，每完成一个单元必须先行验证，严禁在最后批量集中检查。

- 严格通过审查真实产物进行验证，绝不依赖自我汇报。当某项测试过于轻易通过时，先怀疑观测手段本身是否失效，而非系统完美无瑕。
- 委派任务必须配备独立裁判。若执行单元钻 gate 空子，重置并收紧契约。若 gate 本身制定有误，在独立的改动中修复 gate，严禁绕道规避。
- 裁决结论只有 VERIFIED（已验证）、NOT VERIFIED（未验证）或 INCONCLUSIVE（不确定）。不确定不等于通过。严禁隐瞒负面结果。

## Phase D: 保留审计追踪记录

借助 **show-me-your-work** skill 记录执行轨迹。figure-it-out 面对的通常是重大任务，追踪链路应当 commit 入库，方便评审人在 PR 中查阅。追踪记录与代码 diff 一同构成了人类事后信任该工作的基石。

## Phase E: 全局验收与交付

在真实产品环境（而非仅在 harness 中）对照 Phase A 设定的断言进行全盘验收。将任何反复出现的纠偏结论编码为 gate、lint 规则、自动化检查或脚本（遵循 **encode-lessons-in-structure** principle skill）。

**回复格式**：你所设计的 playbook、选定的严谨度级别及其理由、决策追踪记录文件路径、对照断言已验证的内容，以及尚未解决的遗留项。
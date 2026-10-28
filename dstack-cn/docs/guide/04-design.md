# 编写代码前先设计方案

面对棘手的设计，单一尝试往往会把整个方案锁死在模型最初想到的形态中。`/architect` 在动手实现前先敲定类型与边界；`/arena` 针对同一需求并行发起多路尝试，并融合各方案的最优部分；`/interrogate` 则由其他模型充当攻击者，尽力挑刺攻破方案。若任务的核心诉求在于多维覆盖而非方案合成，`/swarm` 会分发切片任务或进行竞速对决并聚合结果。

最常见的两类设计误区：一是直接采纳 Agent 抛出的第一版设计；二是对着未经任何实际代码验证的抽象规划反复修饰。本篇致力于解决这两个痛点。方案要在代码中推演。原型负责解答开放性疑问，README 或入门教程确立最终目标，书面方案规划最后才出炉。

![三台机器人在各自桌案前起草相互竞争的桥梁模型，对应 /architect、/arena 和 /interrogate 评审板块，一位手持剪贴板的裁判机器人正在严苛审视。](./images/design.jpg)

## 用 `/architect` 敲定形态

```text
/architect design the import pipeline before writing any code. i care most about how callers use it.
```

[`/architect`](../../skills/architect/SKILL.md) 会先建立事实锚点：先通过 `/how` 梳理设计所触及的代码逻辑；涉及所有权转移或分层调整时，调用 `/why` 溯源背景。随后它拉起 `/arena` 生成相互竞争的设计草案，每份草案均优先从调用者的实际用法切入，接着列出类型定义、签名说明及模块架构图。

默认情况下，它会在合成最佳方案后直接进入实现。若希望在编码前先审阅设计，明确声明检查点：

```text
/architect with checkpoint. stop and show me before implementing.
```

一旦开始写代码，前期设计并非不可推翻。如果在编码实现时发现多处无关逻辑都在采用同一套绕弯方案，或者类型定义只有靠 `any` 和强制转换才能通过编译，`/architect` 会将其视为设计存在根本缺陷的铁证。它会果断推翻设计草案重新构思，而不是到处缝缝补补。

## 用 `/arena` 发起多路方案竞逐

```text
/arena take my prompt to the arena verbatim. i want to compare their proposals with yours.
```

[`/arena`](../../skills/arena/SKILL.md) 是底层的通用工具。N 个 subagent 针对同一个设计或代码需求并行尝试，各自在专属的 worktree（工作树）或目录中编写。由来自不同模型家族的只读评审员依据评分准则打分。如果当前环境无法运行跨家族模型，协调员会跳过评审员并自行选定基线。协调员会完整通读每个候选方案，挑出基线方案，吸收落选方案中的最佳亮点进行移植融合，并验证最终结果。

```mermaid
flowchart LR
    A[单个任务] --> B[配置好的评审组]
    B --> C[候选方案 1]
    B --> D[候选方案 2]
    B --> E[候选方案 N]
    C --> F[交叉评审]
    D --> F
    E --> F
    F --> G[选定基线方案]
    G --> H[移植融合亮点]
    H --> I[验证效果]
```

当你的 harness 允许为各子任务指定不同模型时，将评审组成员分散到不同模型家族以获得真正的交叉检验；若无法指定，专家组仍能提供相互独立的思考上下文。面对重大决策时可要求生成更多候选方案，普通决策则可适当减少：

```text
/arena this, 5 candidates. the cache key format is expensive to change later.
```

## 用 `/swarm` 覆盖切片任务与竞速对决

```text
/swarm check every package under packages/ against its check.sh. one worker per package. one report.
```

[`/swarm`](../../skills/swarm/SKILL.md) 会将 N 个 worker 分发到相互独立的切片、覆盖率矩阵、严苛测试流、探索分区或预设的竞速路线上。每个 worker 拥有专属的作用域和校验规则，随后汇报 `PASS`、`ISSUES` 或 `BLOCKED`。父进程等待所有 worker 执行完毕，输出一份紧凑的汇总报告，标明所有遗漏或中断项。

当并行化能有效提升覆盖度，或者允许多项独立校验进行竞速时，选用该工具。`/arena` 会给所有 worker 派发同一份设计或代码任务，再选定基线并融合亮点；而 `/swarm` 则是覆盖各个独立切片或按预先声明的规则执行竞速，不包含基线挑选与方案嫁接的过程。

## 用 `/interrogate` 严苛审查

```text
/interrogate the whole branch, but skeptically. no nitpicks unless it's an actual bug or regression.
```

[`/interrogate`](../../skills/interrogate/SKILL.md) 将变更内容及其设计意图交给配置模型上的对抗者角色，各对抗者试图通过在真实代码上运行用例来证明方案有缺陷。不同的对抗者会发现不同的破绽。一项缺陷只有在重新运行其命令并能复现破坏设计意图的失败时，才会被采纳保留。最终报告会列出每项经验证成立的问题及其发现者，同时列出被各对抗者放弃的问题及原因，且不会擅自修改任何代码。

被放弃的缺陷列表也值得一读，你可以视情况推翻其裁定。

## 用原型验证代替空谈争论

永远不要直接采纳第一版设计。要求给出几套备选，并基于肉眼可见的证据做出抉择：

```text
/onacat-mode prototype a few options for the new dropdown menu. take screenshots or videos for me to compare.
```

[Prototype playbook](../../skills/onacat-mode/playbooks/prototype.md) 会在临时目录中构建轻量草案，用单一开关切换各变体，逐一驱动运行，并捕获截图或性能耗时。它同样适用于业务行为和算法逻辑，而不仅限于 UI。原型本质上是用代码做规划。它们让 Agent 能够通过实际运行来解答自身的疑问，而不是凡事都来问你，同时也为你想不到的更优方案留出可能。

同样的思路可以扩展到严谨的大方案设计中。将 `/architect` 与原型验证相结合，并设置人工确认节点（gate）：

```text
/onacat-mode we need rate limiting for external webhooks. /architect it first, and answer open questions with prototypes. let me review before proceeding.
```

不要把对抗者资源浪费在纯抽象的纸面方案上。`/interrogate` 会舍弃任何无法在运行中证实的质疑，没有代码支撑的纯规划很难让他们找到实锤。先用原型敲定疑问，再对构建出的实体进行审查。

## 涉及共享代码时：先写 README

对于将被其他模块或团队调用的公共库或 API，先从用户视角能读到的文档写起：

```text
/onacat-mode write a tutorial for how i would use the new config package first. then /teach me why it beats the current one.
```

优先编写教程会倒逼 Agent 站在调用方视角思考。先向假想用户说明如何使用该 API，再反推具体实现。这份文档同时也会成为 Agent 自我校验的一项客观基准。当文档质量至关重要时，指明 [`/technical-writing`](../../skills/technical-writing/SKILL.md)，以确保教程专注于操作引导，避免混杂成既不像参考手册又不像原理说明的夹生内容。

## 方案成型后再出规划

dstack 刻意没有设计所谓的通用“规划 skill”。当你确实需要一份书面规划时，在方案敲定后提出要求即可：

```text
/onacat-mode turn this design into a plan. small verifiable PRs, each with its own verification steps.
```

[Multi-phase plan playbook](../../skills/onacat-mode/playbooks/multi-phase-plan.md) 会通过原型验证彻底解决所有遗留的开放性疑问，随后为每个 PR 撰写独立章节，每章均以证明变更切实生效的验证步骤结尾。仅有单元测试通过绝不能算作有效证明。这份方案规划就是最终交付物。该 playbook 自身并不负责具体编码实现，但会指明后续由哪个执行 playbook 接手。

对于代码重构迁移，在 Prompt 中确立基准底线：

```text
/onacat-mode plan the migration of our ui library to the new styling system. small verifiable PRs, each with visual regression checks. the result must match the original exactly, bugs included.
```

“包含原有缺陷（bugs included）”这一约束能防止在迁移过程中悄悄顺手修 bug，否则会导致新旧输出无法直接做基线比对。对于持续数天的跨周期项目，你可以把规划阶段性 commit 进仓库，让其他 Agent 能看到正在推进的工作，待任务全部交付后再将其删除。

## 什么样的任务配得上多大规格的设计投入？

你可能会疑惑，是否每一次代码修改都需要大动干戈？当然不是。绝大多数修改完全用不上这些。这里有一份评估梯子：

- 对于改动较小、但心里没底的代码，单独调用 `/interrogate` 进行挑刺审查即可。
- 跨越函数边界或调整归属职责的改动，使用 `/architect`（其内部会自动调度 `/arena`）。
- 独立的单点决策，如命名、数据格式或算法选型，且多路独立探索会有帮助的，直接使用 `/arena`。
- 覆盖率矩阵、并行检查集合、或声明了明确分支的竞速场景，使用 `/swarm`。
- 能够通过简单运行写几行代码就能验证的疑问（如界面布局、耗时评估、实现路径等），用原型验证，不要无休止空谈。
- 回滚成本极高且存在争议的设计，先走 `/architect`，上线交付前再走 `/interrogate` 严把关。
- 跨越多个 PR 的大型任务，在方案形态稳定后再编写分期规划。

`/onacat-mode` 已经内置了这套梯次策略。涉及跨越边界的修改会自动触发 `/architect`，因此你通常只有在需要比默认更严格或更宽松的审查时，才需要直接指明调用。

下一篇：[构建与代码精简](./05-build-and-clean.md)。

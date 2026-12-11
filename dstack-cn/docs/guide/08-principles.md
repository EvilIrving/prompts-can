# 借助 principle 指引方向

dstack 以独立 skill 的形式内置了 25 条 principle（设计与工程法则）。`/onacat-mode` 在每个多步骤任务启动时都会查阅其索引，按任务触发条件激活对应法则，并在回复中明确指明所引用的法则名称以及受其影响而改变的具体决策。

你不需要显式“调用”某条 principle，而是使用它们的名字来精准引导方向。每个名字都对应一条 Agent 已经完整阅读过的明确规则，因此短短一句话往往比写整整一段指令更能精准纠偏。

## 实战中的方向指引

假设 Agent 正准备在一堆老旧适配器上再打补丁挂载一个新适配器：

```text
use subtract before you add. delete the obsolete adapters first, then design what's left.
```

假设它仅因为编译通过就宣称任务完成：

```text
apply prove it works. run the real import flow and show me the written records.
```

假设两个并行尝试正准备向同一个分支写入代码：

```text
separate before serializing shared state. give each attempt its own worktree, no locks.
```

每句指令都能立竿见影，正是因为其背后的规则极为具体。在随后的回复中，Agent 必须明确说清该规则改变了哪项具体决策；如果只是引用了法则名字却未体现任何实际决策变化，说明它仅仅是嘴上提了一句并未真正贯彻。

## 24 条法则概览

核心设计法则，用于决定构建范围以及何时推倒重构：

- [Laziness Protocol（惰性协议）](../../skills/principle-laziness-protocol/SKILL.md)：优先通过删除代码和幅度最小的改动来解决问题。
- [Foundational Thinking（基础先行）](../../skills/principle-foundational-thinking/SKILL.md)：在编写具体业务逻辑前，先确立核心数据结构。
- [Redesign from First Principles（第一性原理重构）](../../skills/principle-redesign-from-first-principles/SKILL.md)：像新需求从第一天起就存在那样，将其自然融入架构。
- [Attack the Premise（直击前提假定）](../../skills/principle-attack-the-premise/SKILL.md)：提炼并记录多次失败修复所共用的底层前提假定，并在尝试下一次修复前直接检验该假定。
- [Subtract Before You Add（先做减法再做加法）](../../skills/principle-subtract-before-you-add/SKILL.md)：在构建新逻辑前，先清理陈旧包袱。
- [Minimize Reader Load（最小化阅读心智负担）](../../skills/principle-minimize-reader-load/SKILL.md)：消除必须让读者在脑中强行记忆的深层抽象与隐蔽状态。
- [Outcome-Oriented Execution（结果导向执行）](../../skills/principle-outcome-oriented-execution/SKILL.md)：重构应直接收敛到目标设计形态，避免维护一次性的临时兼容层。
- [Experience First（用户体验优先）](../../skills/principle-experience-first/SKILL.md)：以用户端最终体验为准绳，而非迁就内部实现的便利性。
- [Exhaust the Design Space（穷尽设计空间）](../../skills/principle-exhaust-the-design-space/SKILL.md)：在缺乏先例参考时，构建两到三个相互竞争的原型方案。
- [Build the Lever（打造自动化杠杆）](../../skills/principle-build-the-lever/SKILL.md)：编写负责执行或验证工作的脚本，以便评审人能够随时复现。当 Agent 反复手动重复同一操作时，让它编写出它所渴望的工具或 skill。只要脚本能每次以完全相同的方式完成某一步骤，就果断使用脚本，把 Agent 留给需要人类判断力的关键环节。

架构设计法则，用于决定状态管理、边界校验与兼容策略：

- [Model the Domain（领域建模）](../../skills/principle-model-the-domain/SKILL.md)：将重复出现的业务规则编码到统一的领域结构中，而非散落在各处的条件分支。
- [Boundary Discipline（边界防线纪律）](../../skills/principle-boundary-discipline/SKILL.md)：在系统外围边界完成严格校验，内部类型间保持充分信任。
- [Type System Discipline（类型系统纪律）](../../skills/principle-type-system-discipline/SKILL.md)：使非法状态在类型层面无法被表达。
- [Make Operations Idempotent（保证操作幂等）](../../skills/principle-make-operations-idempotent/SKILL.md)：让重试操作始终收敛到相同的终态。
- [Migrate Callers Then Delete Legacy APIs（迁移调用方并果断清理废弃 API）](../../skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md)：在同一波次内完成调用方迁移并彻底删除旧 API。
- [Separate Before Serializing Shared State（先解耦隔离再考虑共享状态串行化）](../../skills/principle-separate-before-serializing-shared-state/SKILL.md)：在引入锁等协同开销前，优先消除资源共享。

验证保障法则，用于确立何谓有效证据：

- [Prove It Works（证明确实有效）](../../skills/principle-prove-it-works/SKILL.md)：必须在真实产物上进行检验，而非依赖代理模拟。
- [Fix Root Causes（根治根本原因）](../../skills/principle-fix-root-causes/SKILL.md)：在改动代码前，必须先复现并追溯到根本原因。
- [Find a Reference Implementation（寻找参考实现）](../../skills/principle-find-a-reference-implementation/SKILL.md)：当基于同一假定的第三次尝试仍会徒劳无功时，果断从外部寻求既有标准实现作为事实依据。
- [Sequence Work into Verifiable Units（拆解为可独立验证的工作单元）](../../skills/principle-sequence-verifiable-units/SKILL.md)：每个细分单元都必须以一项可验证的检查收尾，随后再开展下一项。
- [Test Behavior, Not Implementation（测试外部行为而非内部实现）](../../skills/principle-test-behavior-not-implementation/SKILL.md)：断言只针对代码调用者可观测到的外部行为，使得测试在行为被破坏时报错、而在内部细节重构时平稳通过。
- [Explain the Number（解释数字来源）](../../skills/principle-explain-the-number/SKILL.md)：在采信或汇报任何度量数字之前，明确指出其瓶颈受什么制约，并排除测错对象的可能。[`/benchmark-checklist`](../../skills/benchmark-checklist/SKILL.md) 将其转化为 7 个必须由实际运行来回答的严苛追问。

任务委派法则，用于保持并行协作的有序：

- [Guard the Context Window（守护上下文窗口）](../../skills/principle-guard-the-context-window/SKILL.md)：海量读取交给 subagent 处理，主会话只保留精简的核心发现。
- [Never Block on the Human（绝不阻塞等待人工）](../../skills/principle-never-block-on-the-human/SKILL.md)：对于完全可逆的工作直接推进并展示成果。

外加一条元法则：

- [Encode Lessons in Structure（把经验教训固化为结构性约束）](../../skills/principle-encode-lessons-in-structure/SKILL.md)：将重复提醒过两次的建议沉淀为 lint 静态规则、自检断言或自动化脚本。[`/correct`](../../skills/correct/SKILL.md) 能将其推广应用到整个代码仓库，详见 [定制专属扩展](./09-make-it-yours.md#fix-the-environment-with-correct)。

不必死记硬背这份清单。现在大致浏览一遍，当你在实战中抓到 Agent 出现某种苗头、而这里某个名字正好能制止它时，回过头来直接引用。这就是掌握这套词汇的最佳途径。

下一篇：[定制专属扩展](./09-make-it-yours.md)。

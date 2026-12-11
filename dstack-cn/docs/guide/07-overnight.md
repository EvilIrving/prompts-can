# 夜间离线运行

这是前述所有规则与工具带来最大回报的时刻。一个值得信赖、能自我验证工作成果的 Agent，完全可以放手让它通宵独立处理复杂的棘手任务。支撑这种安全感的不是盲目期望，而是清晰可判定的完成条件、彼此隔离的独立 worktree（工作树），以及一份可在次日清晨从容审计的决策日志。

![她在门口挥手道晚安，身后的机器人工厂仍在夜间持续运转，一台机器人在 BUILD LOOP ACTIVE 标牌下的 DECISION LOG 看板上更新记录。](./images/overnight.jpg)

## 引入自主循环前，先建立信任

如果你对一个循环过程缺乏信任，它只会以更快的速度批量产出未经检验的半成品，且随着轮次迭代让问题成倍恶化。在放手让循环自主通宵运转前，确认满足以下四个前提：

- 你曾亲自动手走通该任务，或亲眼看过 Agent 完整跑通一遍，清楚何为正确的结果。
- Agent 拥有与你相同的工具和观测信号：验证 skill、性能分析器、运行时日志。
- 每个阶段都能自证其说，并在产物不达标时有权随时熔断中止流程。
- 你已抽查审阅过多份执行记录，并将反复踩坑的失败点转化成了工具、skill 或检查规则。

只有当这四项全部具备时，才开启全自主循环。在此之前，请保持人工守候。

## 过夜交付契约

一次良好的夜间移交应当包含：目标、完成条件、操作授权以及兜底退出机制。无需长篇大论：

```text
/onacat-mode im going to bed. migrate every caller to the new parser in a fresh worktree off <base>.
done means zero old callers, all parser fixtures pass, old api deleted.
keep a decision log. don't ask me before committing.
keep going until done. if you're truly stuck after a few hours, stop and write up why.
```

拆解分析每句话带来的保障：

- "im going to bed"（我要去睡了）是一条会话级覆盖指令，指示 Agent 不要反复询问，持续推进。
- "done means..."（完成的标准是……）将抽象目标转化为每次循环都能执行的具体检查项。
- "fresh worktree off `<base>`"（基于 `<base>` 创建全新 worktree）确保当前运行不会与你打开的其他工作区产生冲突。
- "don't ask me before committing"（提交 commit 前无需向我确认）提前赋予了代码提交权限，避免 Agent 在此阻塞挂起。
- 循环机制属于调度器的任务，而非 dstack skill。[Autonomous run playbook](../../skills/onacat-mode/playbooks/autonomous-run.md) 会借助调度器基于事件或心跳重新评估完成条件。在当前机器上，它表现为 `schedule.create` 的定时触发与等待机制（参见 [local-execution.md](../../skills/onacat-mode/references/local-execution.md)）。
- 兜底退出机制允许它在真正陷入死胡同时主动终止并记录原因，这远比任由它在 8 小时内天马行空地篡改目标强得多。

由于你将在离开后集中复查这些工作，`/onacat-mode` 会将其路由至 [`/figure-it-out`](../../skills/figure-it-out/SKILL.md)，在动任何代码之前先规划好运行阶段，并挂接决策日志。

若需中途主动终止运行，直接告知 Agent 暂停，或者告知你即将离线或准备重启 Agent。[Pause safely playbook](../../skills/onacat-mode/playbooks/pause-safely.md) 会完成或妥善回滚当前步骤，提交一份半成品检查点 commit，并撰写接续说明。新会话可通过 Session pickup playbook 根据该说明无缝接管。仅说“继续（keep going）”绝不会触发暂停。

## 循环彻夜在做什么

```mermaid
flowchart TD
    A[Check the finish condition] --> B[Make the smallest justified change]
    B --> C[Verify against the real artifact]
    C --> D{Progress?}
    D -->|Yes| E[Commit]
    D -->|No| F[Discard]
    E --> G[Log one decision row]
    F --> G
    G --> A
```

每次迭代只做一处改动、执行一次检验、记录一行日志。毫无效果的改动会被果断舍弃，绝不勉强保留。陷入瓶颈意味着需要调整探索方向而非直接停工，且完成判定条件绝不会为了强行宣告胜利而悄悄放水。

## 次日清晨审计

[`/show-me-your-work`](../../skills/show-me-your-work/SKILL.md) 确保了通宵运行的过程完全可供事后追溯。每一行都会记录时间、执行阶段、决策内容、决策理由、证据索引指针以及最终结果，保存在 `decisions.tsv`（多任务共存时保存在 `.audit/<任务名>.tsv`）的 TSV 文件中。该文件默认仅留存在本地。当工作规模宏大、需要完整决策链条来赢得评审人信任时，可将其 commit 进仓库。

次日回到电脑前时，要求以可供审阅的形式汇报：

```text
/show-me-your-work catch me up on what you did last night
```

在交出总结之前，该 skill 会在不同模型家族下拉起一个独立的审查员，通读决策轨迹和执行记录，并在回复末尾附带 Attention（重点关注）章节，列出最值得你深入审视的存疑点。先阅读该章节，再跳转到其指向的具体日志行。你是在审计关键决策，而不是把整晚的日志从头硬读一遍。

如果只想快速掌握全局状态而非深入审计，可在执行任务的原会话中运行 [`/ketchup`](../../skills/ketchup/SKILL.md)。它仅执行只读操作，用通俗语言梳理自你上次发消息以来发生的所有变动，并附带过程中生成的截图和小图表。随后它会清晰列出当前等待你定夺的事项（如合并确认、授权审批或方案选型），附带其建议选择、支撑依据以及潜在风险，以便你单凭回复就能直接拍板。

## 当面对的是任务队列而非单一任务

上述契约适用于将单个任务推进到明确终态。有些夜晚你需要处理更多任务：例如一组互不关联的改动队列，或一整套大型项目规划。以下两套 playbook 和一个 skill 可以把相同的信任机制成倍放大。

[Autopilot-full](../../skills/onacat-mode/playbooks/autopilot-full.md) 负责将互不依赖的 PR 队列一路推进到完全合并。每个 PR 分配一位专职负责人 Agent，全程负责从构建直至合并；任何负责人均无权仅凭自身裁定擅自合并。一组全新的验证集群会对负责人准备就绪的最新 commit 开展全面核验。后续的 rebase 变基或微小修正只需分配一个全新的验证者；仅在引入新行为或出现大面积 diff 时才会重新拉起全量验证集群。唯有在即将合并的补丁上获得干净彻底的验证裁决后，才被授权合入：

```text
/onacat-mode full autopilot on this queue. each item is independent. i want them merged by morning.
```

[Autopilot-stack](../../skills/onacat-mode/playbooks/autopilot-stack.md) 是去除了自动合并环节的 Autopilot-full。早晨醒来时，你会收到一组经验证通过的 PR 及其评审结论，由你亲自把关合并。PR 仅堆叠在它所依赖的前置 PR 之上。当你希望在最终合并前由自己人眼兜底时，选择该方案而非 Autopilot-full：

```text
/onacat-mode autopilot these five changes, but don't merge. i'll land them in the morning.
```

跨包的整套工程（比如把每个包都迁到新方案）没有自己的 playbook。`/onacat-mode` 会把这类大范围、跨模块的工作路由给 [`/figure-it-out`](../../skills/figure-it-out/SKILL.md)，由它给这套工作设计一次严谨的运行：

```text
/onacat-mode migrate every package to the new store. own it until each one is converted and merged. i'll check in twice a day.
```

## 并行推进多个项目

一条常驻的统筹对话给一个 Agent 一条持续的线程。统筹员不写业务代码，它指挥各个 subagent，一个任务单元派一个，而如果你的 harness 把 subagent 跑在后台或别的机器上，你合上笔记本时活还在继续。发给统筹员的指令前加上 `/onacat-mode`，它派生出的 subagent 就会遵循相关 playbook。它启动的每个 Agent 都会先读 [`worker.md`](../../skills/onacat-mode/worker.md)，所以 worker 会守住启动时定下的标准、可逆的决定自己拍而不是来问你、并把 PR 开成待评审状态。

几项实用的协作习惯：

- 为每个相对独立的工作块（如某项功能、某次迁移、某次性能攻坚或技术债清理）建立专属 Project。多个 Project 可以并行推进。
- 将相关的会话记录（包含已完结的会话）拖入 Project 中，它们会成为该 Project 下所有 Agent 的共享上下文。
- 在每个 PR 合并前部署一套验证集群，并让 Autopilot-stack 或 Autopilot-full 自动运转任务队列。
- 要求统筹员提供有实际数据支撑的规划，并在来问你之前先通过原型验证解答各类开放性疑问。

一条 Prompt 即可启动涵盖从前期调研到落地执行的完整 Project：

```text
/onacat-mode refactor this repo so its architecture is more agent friendly. use /correct and /architect on past commits and review comments to find the mistakes agents make most here. use /recall for context from past chats. answer open questions with prototypes instead of asking me. come back with a plan backed by real data. once i approve it, run it with autopilot-stack or autopilot-full, and ask me which.
```

## 让循环自动化自主触发

上述所有循环依然依赖你人工发起。而定时任务或事件驱动的自动化流程可以彻底免去这一步。软件日常维护非常适合拆分为以下流水线：会话分诊、复现缺陷、修复缺陷、验证修复。两条铁律确保了该流水线的可靠性：

- 每个阶段均有权熔断中止。分诊可能认定该现象属于预期行为，复现环节可能发现根本无法复现，修复环节可能判定修改风险过大。这些判定极具价值，因为它们能阻止劣质成果流向下一阶段，避免付出更高昂的返工成本。
- 每个阶段交接时必须附带客观证据。复现阶段附带异常状态的截图与视频，修复阶段附带前后对比的实测证明。这样人类在阅读一行代码前，就能直观确信 Agent 确实找准并修复了真正的问题。

dstack 本身不附带专门的自动化集成包。通过 **Autonomous run** playbook 将定时任务对接至你的工单系统 API，并赋予一个可判定的前置断言：例如“一个完成分诊的 Issue 必须具备对应标签、清晰的复现步骤以及一份待审阅的初始修复草案”。

**避坑指南**：单纯设定时长绝不等于完成判定条件。“在这个任务上折腾 4 个小时”无法给 Agent 提供任何检验依据，醒来后你面对的只会是 4 小时的无效动作而非实际成果。务必为循环提供一个具备非真即假（pass or fail）判定能力的明确断言。

下一篇：[借助 principle 指引方向](./08-principles.md)。

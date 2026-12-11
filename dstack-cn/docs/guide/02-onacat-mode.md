# 通过 `/onacat-mode` 分发工作

`/onacat-mode` 是整个体系的总入口。你只需给出目标，它会自动匹配 22 个 playbook 之一，将该 playbook 的具体步骤复制到待办任务清单中，并在步骤执行需要时调用其他 skill。本篇将介绍优质 Prompt 的写法，以及你实际只需要写多么简短的内容。

![调度员拉动道岔拉杆，将轨道手摇车上的机器人引向带有灯光的闸口，上方是列出 BUG FIX、FEATURE 和 INVESTIGATION 的 /onacat-mode 调度牌。](./images/router.jpg)

## 你的 Prompt 会经历什么

```mermaid
flowchart TD
    A[Your prompt] --> B[onacat-mode]
    B --> C[Read the Principles section]
    C --> D{Match the task}
    D -->|Read-only question| E[Investigation]
    D -->|Defect| F[Bug fix]
    D -->|New behavior| G[Feature]
    D -->|Structure only| H[Refactoring]
    D -->|Measured slowness| I[Perf issue]
    D -->|Large work or no match| J[figure-it-out]
    E --> K[Verify and report]
    F --> K
    G --> K
    H --> K
    I --> K
    J --> K
```

流程图展示了常见路径。此外，它还包含其他专门的 playbook：指标定向爬升、运行时现象与捕获链路诊断、原型验证、视觉像素级对齐、skill 编写与评估、全自主运行、开启 PR、护航 PR 或分支堆栈直至合入、发布已验证的分支堆栈、自动无人值守维护 PR 队列或堆栈、会话断点接续、安全暂停、多阶段规划以及 worktree（git 工作树）清理。完整列表参见 [playbook 目录](../../skills/onacat-mode/playbooks/)。

## 直奔目标，拒绝繁文缛节

无需撰写冗长的规格书。直接说明哪里坏了或者想要什么，外加你已知且能帮 Agent 节省时间的事实：

```text
/onacat-mode users get two notifications after a retry. repro first, then fix and verify.
```

这是一个典型的缺陷修复（Bug fix）Prompt。“先复现（repro first）”是一项硬性约束，而不是礼貌用词，playbook 会严格遵守。观察待办任务清单，其中会填入 Bug fix 的具体步骤。

## Prompt 中该包含什么

一条实用的 Prompt 最多包含以下五点，每点只需一句话：

- **目标**：说清哪里出了问题，或者你想要什么。
- **完成判定标准（done check）**：必须具备明确的通过或失败标准。“优化一下”或“研究一小时”不叫完成判定标准。
- **你希望看到的证明**：要求提供真实命令输出、流程演示录屏、数据库存储值或前后对比数据。
- **你已知的事实**：异常现象、复现步骤、日志行或链接，能替 Agent 省去漫无目的的检索。
- **真正的硬性约束**：“先复现（repro first）”、“暂不要修改任何代码”、“保证行为零变动”、“修改前先等我审核”等，都会改变 Agent 的行为策略。

一条涵盖全部五要素的示例：

```text
/onacat-mode the csv export drops its last row since yesterday's deploy. failing job id is 4812. repro first, then fix. done means the 60k-row fixture exports every row. show me the row counts before and after.
```

有两样东西建议省略：

- **实现方式（how）**：指明要达到的目的即可，给 Agent 留出空间，让它去寻找比你预设更好的路径。不要在 Prompt 中手写 skill 清单（详见下文避坑说明）。
- **过早抛出你对根因的推测**：过早给出推测会将检索范围局限在你指定的方向。不妨让 Agent 先复述问题，然后再分享你的直觉判断。

对于上下文杂乱的报告（如冗长的聊天记录或含糊的缺陷反馈），先把“复述问题”作为第一步：

```text
/onacat-mode read this thread. restate the underlying issue in your own words, in plain english. don't change any code yet.
```

理解偏差会在复述中立刻暴露，而此时还没有产生任何代码。在这一步纠偏只需多发一条消息，避免产生一堆错误的修改。如果只想进行复述而不启动任何 playbook，可运行 [`/in-your-own-words`](../../skills/in-your-own-words/SKILL.md)，让 Agent 复述它所理解的目标以及试图解决的核心问题。

若不确定 Prompt 方向是否精准，发送前可先用 [`/sharpen`](../../skills/sharpen/SKILL.md) 提炼：

```text
/sharpen write a migration guide for the v2 config format.
```

Agent 会指出：顶尖工程师会做哪些你没提及的事、他们会从哪些最原始的原材料切入、采用什么方法和工具、以及除了你和 Agent 之外有什么客观标准能证明结果正确。随后它会改写你的 Prompt，要求精准做到这些——挖掘更深但不盲目放大范围。改写后的 Prompt 会要求 Agent 把能靠实验定下来的选择先做成原型，再从它看到的东西里推荐一个选项；涉及产品判断和个人偏好的选择则留给你。它不会直接执行该任务。阅读改写后的 Prompt，确认后再发送（如配合 `/onacat-mode`）。

说不清自己要什么时，先拿你自己的描述和文件跑一遍 [`/reframe`](../../skills/reframe/SKILL.md)：

```text
/reframe the settings page saves some fields right away and others only on submit, and people lose edits.
```

Agent 会给出 8 到 12 个专业术语，按每个术语能改变你最终做出来的东西多少排序。每个术语都会说清楚它对应你描述里的哪一部分、哪个真实项目在用（链接会核对过）、以及拿到它之后你可以让 Agent 去做什么。它还会从 2 到 3 个相邻领域借来同一个问题的其他叫法，并指出每处类比在哪里不成立。然后它用这些新词改写你的描述。把改写的版本发出去，或者在它上面再跑一次 `/sharpen`。

## 后续简短跟进

当会话中已经具备充足上下文时，后续 Prompt 可以极度精简。以下任何一句都足够：

```text
/onacat-mode do it
```

```text
continue
```

```text
keep going until done
```

简短指令之所以有效，是因为 playbook 自身承载着结构。在每一轮中让 `/onacat-mode` 持续保持在上下文中取决于具体 harness。[安装 dstack](./01-setup.md#install) 介绍了其加载方式。你的指令传递意图，skill 负责保证严谨。

## 用 "new task" 切换任务

漫长的会话会积聚上一个任务的上下文。更换讨论主题时，请明确声明：

```text
/onacat-mode new task. figure out why the cache entry survives logout. don't change any code yet.
```

"new task" 会告知 `/onacat-mode` 重新进行任务匹配，而不是继续执行上一个 playbook；"don't change any code yet" 则将其严格锚定在调查（Investigation）路径。若缺少这两句话，正处于 Feature 流程中的模式很容易把你的新问题当成该功能的下一步。

## 为并行工作分配独立工作区

若在一台机器上针对同一个代码仓库同时运行多个 Agent，它们会在工作树、端口和构建产物上产生冲突。最佳隔离手段是为每个任务建立独立的 git worktree（工作树）：拥有独立的分支、检出目录和构建产物。每个 worktree 对该任务而言就如同独立的环境：机器上的其他进程不会共享其文件、端口或构建产物。

一开始就明确要求建立 worktree：

```text
/onacat-mode new task. branch off <base> in a fresh worktree, then port the parser change there.
```

每个任务都在独立的分支和 worktree 中运行，Agent 之间互不干扰。[Opening a PR playbook](../../skills/onacat-mode/playbooks/opening-a-pr.md) 针对代码变更默认就会基于 worktree 执行，因此通常只有在需要指定基线分支或存放位置时才需特别指明。

worktree 会逐渐堆积。当磁盘空间紧张时，直接提问：

```text
/onacat-mode what's eating my disk? prune the worktrees that are safe to prune.
```

[Worktree cleanup playbook](../../skills/onacat-mode/playbooks/worktree-cleanup.md) 会根据合并状态、未 commit 的改动以及哪些会话仍在引用来对各个 worktree 分类。它只清理经证据确认安全的部分，对于包含未 commit 代码的目录会暂停并等待你的决定。

## 离线运行

当你需要离开电脑时，说明完成判定标准即可离开：

```text
/onacat-mode im stepping away. keep going until the migration check reports zero old callers. log your decisions.
```

后续需要集中复查的工作会自动路由至 [`/figure-it-out`](../../skills/figure-it-out/SKILL.md)，由它规划运行阶段并维护由 [`/show-me-your-work`](../../skills/show-me-your-work/SKILL.md) 记录的决策日志。[夜间离线运行](./07-overnight.md) 详细介绍了完整的过夜运行契约。

**避坑指南**：不要在 Prompt 中手动罗列 skill（如“先用 /architect，再用 /arena，然后用 /interrogate……”）。playbook 已经编排好了先后顺序，手工指定的序列往往会打乱或遗漏 playbook 本该保留的关键步骤。仅在需要明确覆盖某一步骤的具体决策时才指名具体的 skill。

如需了解完整的路由规则，请阅读 [`onacat-mode`](../../skills/onacat-mode/SKILL.md)。

下一篇：[理解代码](./03-understand.md)。

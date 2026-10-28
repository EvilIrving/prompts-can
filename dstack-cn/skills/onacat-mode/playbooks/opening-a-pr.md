### 发起 PR（Opening a PR）

在所有其他 playbook 执行到尾声时标准调用。

**工作区（Worktree）**。基于 main 切出的 git worktree（工作区）开展工作。subagent 默认继承该工作区。在 `worktree: true` 模式下，每个子单元获得专属的受管 worktree，同一分支上的并行子单元绝不冲突；若无该模式，在子单元交替间执行 `git fetch && git reset --hard origin/<branch>`。若分支中混入了无关改动的脏数据：导出 patch 补丁，拉取全新 worktree 并应用。若 worktree 彻底陷入混乱：从 main 重置，以最小改动重新编写。

**提交（Commits）**。开发阶段大胆 commit。发起 PR 前，通过 rebase 整理为小巧、有序的提交链。每个 commit 都是未来独立的 PR：可独立合入、逻辑清晰地叙述演进过程。微调归属于刚完成的提交时使用 amend；改动逻辑可独立拆分时新建提交。Commit 正文无需复述标题内容。

**代码合并请求（PRs）**。若环境支持 `deslop` skill（dstack 未内置），在 commit 前针对 diff 执行去空话处理；并在提交审查前运行 `/no-comments`。所有 PR 标题、描述和 commit 正文均严格依据 `/technical-writing` 规范起草（覆盖除 Diátaxis 以外的所有层级，严格遵守 STE 词汇规范：一个动作使用一个词、保留冠词、优先使用简单动词而非 `-ing`），随后经由 `/unslop` 润色。

**标题规范**。采用 Conventional Commits 规范：`type(scope): subject`，末尾不加句号。Type 可选 `feat`、`fix`、`docs`、`refactor`、`test`、`chore` 或 `perf`。Scope 为领域模块，例如 `dstack` 或 `onacat-mode`。Subject 保持短小、使用祈使语气，并在改动围绕具体符号展开时指明真实的符号名，例如 `fix(dstack): retarget opening-a-pr babysit trigger`。

**描述规范**。PR 正文是提供给手握代码 diff 的评审人的一分钟简报，而非详尽的实验记录。它说明改动因何而生、略去了什么、可能破坏什么，以及你如何证明其正常工作。使用短小、简练的句子，减少标识符堆砌，拒绝大段文字墙。正文将直接转化为 squash commit 的正文，因此整体篇幅控制在 40 行左右。严格按序使用以下 `##` 二级标题，不使用加粗引子；无话可说的章节直接省去：

- `## Why`：阐明核心问题与技术路径，1 到 3 句短句。禁止出现 commit SHA、rebase 谱系或“基于 main 分支”等套话废话。
- `## What changed`：1 到 3 个简短列表项。仅在改动围绕真实符号或路径展开时才点名。重命名或重定向目标时注明两端对应关系。
- `## Scope`：必填。1 到 3 项简要说明其涵盖的范围以及刻意排除的内容（后续跟进项、已知盲区）。禁止在此处罗列具体符号、路径或展开逐文件说明。
- `## Tradeoffs`：仅列出评审人必然会追问的已否决备选方案。无真正选择余地时直接略去。
- `## Blast Radius`：1 到 2 句话说明波及哪些人群或模块，以及为何安全或存在何种风险。若 main 分支当前已跑红，说明放任其跑红的代价。
- `## Verification`：1 到 3 个列表项，每项说明真实的运行链路及输出结果。涉及性能：提供单一核心指标及单位、`修改前 → 修改后` 数据对比，并附带指向 arena 或 swarm 目录的链接以供查阅详尽数据。严禁堆砌样本量方法论、swarm 走查流水账或冗长指标表格。

在上述章节之后，若视频或截图能够证实论据，予以附带展示。完整的 commit SHA、swarm 或 arena 链路流水账、自动化修正长篇大论、逐文件勾选清单以及“CLEAN”裁决结论，均存放于关联产物中，严禁塞入 PR 正文。

**代码托管工具**。创建、编辑、查看、监听及合并操作统一使用 GitHub CLI（`gh`）。

**内置 PR 工具**。当当前环境提供了内置 PR 工具时，创建、编辑、修改基线及标记就绪必须经由该工具执行，严禁调用命令行 CLI。CLI 创建的 PR 会丢失内置工具所追踪的关键上下文。仅对内置工具未覆盖的操作、或环境完全缺乏此类工具时，才调用当前配置的代码平台 CLI。

**规模与堆叠**。五个小巧的 PR 远胜过一个庞大的巨型 PR。堆叠是指基线分支形成的调用链：根部 PR 目标基线指向主干分支；每个子分支 rebase 到其父分支的确切 tip 上，其 PR 目标基线指向父分支。当下层父分支合并后，依据 `playbooks/shipping.md` 步骤 4 将其子分支改道指向主干分支。缺乏内置 PR 工具时，依据配置的平台，创建子 PR 执行 `gh pr create --status open --base <parent-branch>` 或 `gh pr create --base <parent-branch>`；修改基线执行 `gh pr edit <pr> --base <parent-branch>`。仅有彼此独立的工作才直接从主干切出分支。在开展大规模堆叠工作前，先基于主干完成 rebase。

**就绪状态**。所有 PR 发起时即处于 ready 状态，绝不发起草稿（draft）。内置 PR 工具可能默认使用 draft，因此经由其调用的每次创建均需显式传参 `draft: false`。使用 `gh` 时，省略 `--draft` 参数。若 PR 依然意外以草稿形式创建，通过 PR 工具将其标记为就绪，或依据平台执行 `gh pr ready <number>`。在提及 PR 状态前，先执行 `gh pr view <number>` 核验。

**跟进托管**。发起 PR 绝不自动开启 babysit 跟进。输出 PR 链接后继续推进后续构建，先完成当前阶段或整个堆叠链的编写。唯有在整个堆叠链构建完成、且用户显式提出要求时，才单独执行 babysit 轮次。为每个新 PR 频繁跟进会直接拖慢构建节奏，并把宝贵的检查开销浪费在后续波次必然会重启的 commit 上。当外部反馈偏离初衷意图时，坚决提出质疑纠偏。

发起 PR 的 subagent 依次执行 `deslop` skill（若配置了）、`/no-comments`，并输出 PR 链接。随后直接返回父会话而不擅自执行 babysit，除非该 subagent 属于 Autopilot-full 或 Autopilot-stack 的专属负责人。该负责人的任务说明本身就包含 babysit 循环，构成了 `playbooks/babysit.md` 所等待的触发条件。该负责人在上报 code-ready 后启动循环，上报 merge-ready，且豁免遵守此处以及 `playbooks/babysit.md` 中关于“直至整个堆叠链构建完毕才开启 babysit”的限制规则。
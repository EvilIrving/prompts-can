---
name: arena
description: "并行启动 N 个候选方案处理同一任务，选出最佳基准，并将其他方案中最强的部分嫁接融合进去。适用于 /arena、'arena this'、'throw it in the arena'，或对复杂产物单次尝试容易定错方案的场景。"
license: MIT
---

# Arena

在启动任何操作前，先建待办清单，每个阶段对应一项（Frame、Fan out、Cross-judge、Pick、Graft、Verify）。

## Phase A: 明确目标与评分标准（Frame）

所有候选方案接收完全相同的提示词，因此提示词就是契约。

1. 明确各候选方案要产出的具体产物。
2. 制定评估细则，提炼 3 到 6 条针对*当前*任务的可量化评审指标。这是 Phase D 用于挑选基准的工具；候选方案本身只接收任务目标。
3. 从模型配置的 `arena runners` 那一行选跑者（`~/.agents/dstack-models.md`；各家路径见 **setup-dstack** skill）。这一行是个列表，一个条目一个跑者。没有配置，或者某个条目是 `inherit-parent` / `auto`，这一席就跑会话模型：harness 需要模型参数时，不传或传 `'inherit'`。harness 不认某个条目，就砍掉这一席，至少留两个跑者，并说明。arena 覆盖多个设计方向时多开几个跑者；活是拼生成量而不是拼判断时，同一个模型用 N 次。按 **onacat-mode** skill 的 Subagents 章节给每个子代理定推理档位。
4. 依据 **separate-before-serializing-shared-state** principle（原则）skill，为每个候选方案分配独立输出路径（条件允许时使用 git worktree（工作区），否则使用 `/tmp/arena-<slug>/candidate-<n>/`）。

## Phase B: 并行散播（Fan out）

在单次工作流中调用 `runs.all` 并行唤起全部 N 个 subagent（子代理）。为每个 subagent 注入任务、共享输入产物路径、独立输出路径，并要求生成目标产物以及一份简短原由说明（写明考量过的备选方案及否决原因）。

若某个候选方案没有产出，按 N-1 个方案继续推进，并记录掉队情况。

## Phase C: 交叉评审（Cross-judge）

等 Phase B 的候选方案全部完成，从模型配置的 `arena cross-judge pool` 那一行派一名只读裁判。裁判要来自跟父会话不同的模型家族；条目是 `inherit-parent` / `auto` 就跑会话模型，你要是说不清父会话跑的是哪个模型，就说明跨厂牌检查没做。你按 Phase D 读方案的同时，裁判按路径标签给每个候选方案逐条打分，并推荐一个基准。

## Phase D: 选定基准（Pick a base）

挑选基准前，通读每个候选方案全文。对照评估细则逐项打分，杜绝凭整体感觉定夺；若 Phase C 执行了交叉评审，比对双方结论。若对基准方案意见一致，直接确立基准。若出现分歧，说明其中一方存在偏见，或评估指标存在歧义。仔细阅读双方的设计原由后再作裁定。

选择未来维护者最容易扩展、且不易破坏系统不变式的方案作为基准。两份方案难分伯仲时，依据 Laziness Protocol 优先选用边界更清晰、API 更精简的方案。

## Phase E: 嫁接融合（Graft）

再次逐一审阅未入选的候选方案，提炼值得迁移到基准方案中的闪光点；通常每个未入选方案只取一到两处亮点，切忌大包大揽。依据 **redesign-from-first-principles** principle skill 手工融合每个嫁接点，确保最终结果在统一认知模型下保持逻辑自洽。切勿机械拼凑。

若各候选方案结构趋同，说明各方高度共识。记录这一现象并直接采用共识结构，无需嫁接。若各方案分歧巨大，说明 Phase A 需求界定不清。应重新明确标准并重跑流程，切勿简单拉平差异强行折中。

## Phase F: 验证（Verify）

依据 **prove-it-works** principle skill，像检验普通产物一样对融合后的产物执行完整验证。若验证发现了 arena 遗漏的问题，说明要么 Phase A 界定有误（重新界定并重跑），要么某个候选方案早已指出但融合时被遗漏（返回 Phase E）。切勿掩盖缺陷。

## 输出产物

一份融合后的最终产物，并附带简短的融合说明：记录基准方案及其入选理由、交叉评审结论（或 Phase C 跳过评审说明）、每个嫁接点及其来源方案、否决内容及原因、方案趋同或掉队记录，以及最终验证结果。
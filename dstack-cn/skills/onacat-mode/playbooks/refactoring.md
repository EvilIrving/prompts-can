### 代码重构（Refactoring）

**由你全权守护行为契约。调整的是代码结构，对外行为保持绝对不变。** 与增加行为的 Feature 以及修正缺陷的 Bug fix 有着明确界限。

若在重构清理过程中发现了缺失的功能或真实 bug，必须拆分出去；先对照固化的契约交付结构性改动。允许重新设计，但必须明确界定并路由至 Feature。大规模或横切全局的结构性工作属于 **figure-it-out** skill 的范畴。本 playbook 专注于聚焦到中等规模的重构改动。

1. 先行固化行为契约。把受影响的子系统追一遍摸清契约，随后编写表征测试（characterization test）、快照或等价性验证 harness，在改动任何结构前完整捕获现有行为。若该区域缺乏测试覆盖，在动代码结构前必须先补齐此防线。单纯的类型检查与 lint 不算固化。
2. 依据 **principle-model-the-domain** 指明当前代码欠缺何种领域结构。若现有结构清晰且内聚在局部，平淡无奇的代码直接保留。重塑结构的目标必须是消除多余条件分支或非法状态，而非凭空增加间接层。
3. 明确终态架构形态。阐明若在今天全新构建，模块布局、核心类型与调用拓扑应当是什么形态（**principle-foundational-thinking**、**principle-redesign-from-first-principles**）。若终态跨越函数边界，在动手迁移前先运行 **architect** skill 定形状。
4. 先做减法再做加法。在引入新架构前，先删除冗余死代码、压平仅有单调用方的薄包装层、剔除重复的校验器，并清理悬空引用（**principle-subtract-before-you-add**）。仅交付达成终态架构的最小改动（**principle-laziness-protocol**）。“或许有用”的主观臆测性清理一律坚决回退。
5. 拆成一小步一小步行为不变的动作，每一步都让固化测试保持绿。改 API 形状时，同一波里把所有调用方迁完、把旧 API 删掉（**principle-migrate-callers-then-delete-legacy-apis**）。不搞兼容垫片，不搞新旧并行的两套路径。每个改名都对着真实文件抽查一遍，改名会悄悄漏掉字符串、散文和反向引用里的用法。机械性的改动委派给子代理，模型读 **setup-dstack** 里 `feature, refactoring` 那一行（`~/.agents/dstack-models.md`，行里是 `inherit-parent` 或 `auto` 就继承会话模型），范围写具体（文件路径、要挪哪些名字、要守住的行为）。按 Subagents 章节给每个子代理选匹配的推理档位。
6. 在真实产物上证明对外行为毫无改变，绝不能止步于“编译通过”（**principle-prove-it-works**）。对于较大幅度的重构，执行等价性校验：比对新旧输出数据 diff 的脚本、将录制的 baseline 数据重新在改动后代码上回放，或使用驱动工具在对应界面上执行冒烟实测。
7. 确认本次改动是否值得保留。成功的衡量标准是有效降低读者的认知负担（**principle-minimize-reader-load**）。若 diff 未能在某处实质降低理解成本，坚决予以回退。
8. 通过 rebase 整理为小巧有序的 commit：减法代码提交先行，随后是核心重构提交，最后是后续收尾清理提交。遵循 **sequence-verifiable-units** principle skill 组织提交，确保每个保持行为不变的切片在开启下一个单元前均跑绿通过。运行 **Opening a PR**。

**回复格式**：调整的代码结构、用于约束的原有契约、等价性证明、认知负担的改善差值、合入的内容以及被回退的内容。严禁引入任何新行为。
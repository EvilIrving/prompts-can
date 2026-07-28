# 关于近期 Claude Code 质量反馈的更新

**原文：** https://www.anthropic.com/engineering/april-23-postmortem  
**公司：** Anthropic  
**类型：** Engineering  
---

我们把近期关于 Claude Code 质量问题的反馈追溯到了三处独立改动。下面说明发生了什么，以及我们会如何改进。

过去一个月，我们一直在调查部分用户反馈「Claude 回复变差了」的问题。最终把这些反馈对应到了三处互不相关的改动，分别影响了 Claude Code、Claude Agent SDK 以及 Claude Cowork。**API 未受影响。**

截至 4 月 20 日（v2.1.116），三处问题均已修复。

本文说明我们查到了什么、修了什么，以及为了让类似问题更难再次发生，我们会做哪些改变。

我们非常严肃地对待「质量下降」类反馈。我们从未有意降低模型能力，也很快确认了 API 与推理层本身没有问题。

经排查，我们定位到三个不同问题：

- **3 月 4 日**：我们把 Claude Code 的默认 reasoning effort（推理力度）从 `high` 改为 `medium`，以缓解部分用户在 `high` 模式下出现的极长延迟——长到 UI 像卡死一样。这是错误的取舍。4 月 7 日我们回滚了该改动；用户明确表示更希望默认更高智能，简单任务再自行降低 effort。此问题影响 Sonnet 4.6 与 Opus 4.6。
- **3 月 26 日**：我们上线了一项改动：对闲置超过一小时的会话，清理 Claude 较旧的 thinking（思考）内容，以降低用户恢复会话时的延迟。一个 bug 导致清理会在该会话剩余所有 turn 上反复发生，而不只是一次，使 Claude 显得健忘、重复。4 月 10 日修复。此问题影响 Sonnet 4.6 与 Opus 4.6。
- **4 月 16 日**：我们在 system prompt 中增加了「减少冗长」的指令。与其它 prompt 改动叠加后损害了编码质量，于 4 月 20 日回滚。此问题影响 Sonnet 4.6、Opus 4.6 与 Opus 4.7。

由于每处改动影响的流量切片不同、上线时间也不同，汇总起来就像「大面积、不稳定的质量下降」。我们从 3 月初就开始调查反馈，但起初很难与用户反馈的正常波动区分开；内部使用与评测也未能立即复现。

## 改动一：Claude Code 默认 reasoning effort

2 月在 Claude Code 中发布 Opus 4.6 时，我们把默认 reasoning effort 设为 `high`。

很快有用户反馈：Opus 4.6 在 high effort 下偶尔会想太久，UI 像冻结，延迟与 token 用量对这部分用户不成比例地高。

一般而言，模型想得越久，输出越好。Effort 档位就是 Claude Code 让用户在「多思考」与「低延迟、少撞用量上限」之间做权衡的方式。我们在校准各模型的 effort 档位时，会参考 test-time-compute 曲线上的合理点，给用户足够选择空间。在产品层，我们再选定默认点，并把它作为 effort 参数发给 Messages API；其它选项则通过 `/effort` 提供。

内部评测与测试显示：medium effort 在多数任务上智能略低，但延迟显著更低；也没有 high 模式下偶发的超长尾延迟问题，并有助于用户把用量用得更久。于是我们把默认改为 medium，并通过产品内对话框说明了原因。

上线后，用户开始反馈 Claude Code「变笨了」。我们做了多轮产品迭代，让当前 effort 更显眼（启动提示、行内 effort 选择器、恢复 ultrathink 等），但多数用户仍停留在 medium 默认。

收到更多客户反馈后，我们在 **4 月 7 日** 撤回了该决策。现在：Opus 4.7 默认 `xhigh` effort，其它模型默认 `high`。

## 改动二：缓存优化误删了历史推理

Claude 在任务中的推理内容，通常会保留在对话历史里，以便后续每一轮都能看到它为何做过那些编辑与工具调用。

3 月 26 日，我们上线了一项本意是提效的改动。我们使用 prompt caching（提示缓存），让连续 API 调用对用户更便宜、更快。Claude 在请求时把 input tokens 写入缓存；一段时间无活动后，该 prompt 会从缓存中被淘汰，给其它 prompt 腾空间。我们会仔细管理缓存利用率（更多见我们的相关说明）。

设计本应很简单：若会话闲置超过一小时，可以通过清理旧的 thinking 段落来降低恢复会话的成本。反正这次请求本就会 cache miss，我们可以剪掉不必要的消息，减少发给 API 的未缓存 token。之后再恢复发送完整推理历史。实现上我们使用了 `clear_thinking_20251015` API header，并配合 `keep:1`。

**实现有 bug。** 它没有只清理一次 thinking 历史，而是在该会话剩余每一个 turn 上都清理。一旦会话跨过闲置阈值，之后该进程的每次请求都只让 API 保留最近一块推理、丢弃之前的全部内容。问题还会叠加：若你在 Claude 还在做 tool use 时发了跟进消息，那会在坏掉的 flag 下开启新 turn，于是连当前 turn 的推理也会被丢掉。Claude 会继续执行，但越来越记不起自己为何选择那样做。这就是用户报告的健忘、重复与奇怪工具选择。

由于后续请求持续丢掉 thinking 块，这些请求也更容易 cache miss。我们相信这也推动了另一类反馈：用量上限比预期消耗得更快。

两个无关实验起初让我们很难复现：一个仅内部的、与消息排队相关的服务端实验；以及一项关于 thinking 展示方式的正交改动——后者在大多数 CLI 会话中抑制了该 bug 的表现，因此即便测试外部构建时也没抓到。

这个 bug 落在 Claude Code 的上下文管理、Anthropic API 与 extended thinking 的交叉处。它经过了多轮人工与自动化 code review、单元测试、端到端测试、自动验证与 dogfooding，仍然合入。再叠加只在边角场景（过期会话）触发、复现困难，我们花了超过一周才发现并确认根因。

调查中，我们用 Opus 4.7 对相关 PR 做了 Code Review 回测。在提供收集完整上下文所需的代码仓库时，Opus 4.7 找到了该 bug，Opus 4.6 没有。为防止再犯，我们正在为 code review 增加更多仓库作为上下文支持。

我们在 **4 月 10 日** 的 v2.1.101 中修复了该 bug。

## 改动三：为减少冗长而改 system prompt

我们最新的模型 Claude Opus 4.7，相对前代有一个明显行为特点：如发布时所述，它往往更冗长。这让它在难题上更强，但也产生更多输出 token。

发布 Opus 4.7 前几周，我们已开始为 Claude Code 做适配。每个模型行为略有不同，每次发布前我们都会优化 harness 与产品。

我们有多种手段降低冗长：模型训练、prompting、以及产品侧改进 thinking UX。最终这些都用了，但 system prompt 里的一处新增对 Claude Code 中的智能表现产生了过大影响：

> “Length limits: keep text between tool calls to ≤25 words. Keep final responses to ≤100 words unless the task requires more detail.”

（字数限制：工具调用之间的文本 ≤25 词；最终回复 ≤100 词，除非任务需要更多细节。）

经过多周内部测试，且在我们跑过的评测集上没有回归后，我们对该改动有信心，并在 **4 月 16 日** 随 Opus 4.7 一起上线。

调查中，我们用更广的评测集做了更多 ablation（逐行去掉 system prompt 以理解每行影响）。其中一项评测显示 Opus 4.6 与 4.7 均下降约 3%。我们立即在 **4 月 20 日** 发布中回滚了该 prompt。

## 今后我们会怎么做

为避免再出现类似问题，我们将做几件事：让更大比例的内部同事使用与公版完全一致的 Claude Code 构建（而不是我们用来测新功能的版本）；改进内部使用的 Code Review 工具，并把改进版交付给客户。

我们还会对 system prompt 改动加更严控制。对 Claude Code 的每一次 system prompt 变更，我们都会跑一套按模型划分的广泛评测，继续做 ablation 理解每一行影响，并已构建新工具，使 prompt 变更更易 review 与审计。我们还在 CLAUDE.md 中补充了指引：面向特定模型的改动必须门控到对应模型。对任何可能与「智能」权衡的变更，我们会加入 soak period（浸泡期）、更广评测与渐进 rollout，以便更早发现问题。

我们最近创建了 X 账号 @ClaudeDevs，以便更深入地解释产品决策及其理由。同样的更新也会集中发在 GitHub 的讨论串中。

最后，感谢用户：那些持续使用、反馈并耐心等待的人们。我们对你们的反馈与耐心深表感谢。

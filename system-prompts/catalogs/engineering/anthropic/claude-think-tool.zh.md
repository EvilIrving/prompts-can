# 「think」工具：让 Claude 停下来思考

**原文：** https://www.anthropic.com/engineering/claude-think-tool  
**公司：** Anthropic  
**类型：** Engineering  
---

一种在复杂工具使用场景中，让 Claude 停下来思考的新工具。

发布于 2025 年 3 月 20 日

一种提升 Claude 复杂问题解决表现的新工具。

### Extended thinking 更新

2025 年 12 月 15 日

自初始发布以来，extended thinking（扩展思考）能力已有提升，因此在多数情况下我们建议使用该功能，而不是专用的 think 工具。Extended thinking 能提供类似收益——给 Claude 空间去推理复杂问题——且集成与表现更好。实现细节见我们的 extended thinking 文档。

在持续增强 Claude 复杂问题解决能力的过程中，我们发现一种特别有效的方法：一个「think」（思考）工具，在复杂任务中为结构化思考创造专用空间。

这一简单却强大的技巧——如下文所述，它与 Claude 新的「extended thinking」能力不同（实现细节见相关文档）——显著提升了 Claude 的智能体工具使用能力，包括遵循策略、做一致决策，以及处理多步问题，且实现开销极小。

本文探讨如何在不同应用中实现「think」工具，并基于已验证的基准结果，分享给开发者的实践建议。

## 什么是「think」工具？

借助「think」工具，我们让 Claude 在到达最终答案的过程中，可以加入额外的思考步骤——并拥有自己的专用空间。

听起来像 extended thinking，但概念不同。Extended thinking 关乎 Claude 在开始生成回复**之前**做什么：它会深度考虑并迭代其计划，然后再行动。「Think」工具则是让 Claude **在已经开始生成回复之后**，能增加一步：停下来想一想是否已经掌握了继续前进所需的全部信息。这在执行长链工具调用，或与用户进行长多轮对话时尤其有用。

因此，「think」工具更适合：仅凭用户查询，Claude 尚不具备形成回复所需的全部信息，且需要处理外部信息（例如工具调用结果中的信息）的场景。Claude 用「think」工具做的推理，不如 extended thinking 全面，而更聚焦于模型新发现的信息。

我们建议在更简单的工具使用场景——如非顺序工具调用或直接的指令遵循——中使用 extended thinking。Extended thinking 也适合编码、数学、物理等不需要 Claude 调用工具的用例。「Think」工具更适合：Claude 需要调用复杂工具、在长链工具调用中仔细分析工具输出、在策略密集环境中导航详细指南，或做每一步都建立在前一步之上、出错代价高的顺序决策。

以下是用 τ-Bench 标准工具规范格式的示例实现：

```json
{
  "name": "think",
  "description": "Use the tool to think about something. It will not obtain new information or change the database, but just append the thought to the log. Use it when complex reasoning or some cache memory is needed.",
  "input_schema": {
    "type": "object",
    "properties": {
      "thought": {
        "type": "string",
        "description": "A thought to think about."
      }
    },
    "required": ["thought"]
  }
}
```

## 在 τ-Bench 上的表现

我们用 τ-bench（tau-bench）评估「think」工具。这是一个全面基准，用于测试模型在真实客服场景中使用工具的能力，且「think」工具是该评估标准环境的一部分。

τ-bench 评估 Claude 能否：

- 与模拟用户进行真实对话
- 一致地遵循复杂的客服智能体策略指南
- 使用多种工具访问和操作环境数据库

τ-bench 的主要指标是 **pass^k**：对给定任务，k 次独立试验**全部成功**的概率，再对所有任务取平均。与其他 LLM 评估常见的 pass@k（k 次中至少一次成功）不同，pass^k 评估的是一致性与可靠性——对客服应用至关重要，因为持续遵守策略必不可少。

### 表现分析

我们的评估比较了多种配置：

- 基线（无「think」工具，无 extended thinking 模式）
- 仅 extended thinking 模式
- 仅「think」工具
- 「think」工具 + 优化提示（针对航空领域）

结果表明，当 Claude 3.7 在基准的「航空（airline）」与「零售（retail）」客服领域有效使用「think」工具时，提升显著：

- **航空领域：** 「think」工具 + 优化提示在 pass^1 上达到 0.570，基线仅为 0.370——相对提升约 54%；
- **零售领域：** 仅「think」工具达到 0.812，基线为 0.783。

**Claude 3.7 Sonnet 在 Tau-Bench「航空」领域四种配置下的表现：**

| 配置 | k=1 | k=2 | k=3 | k=4 | k=5 |
|------|-----|-----|-----|-----|-----|
| "Think" + Prompt | 0.584 | 0.444 | 0.384 | 0.356 | 0.340 |
| "Think" | 0.404 | 0.254 | 0.186 | 0.140 | 0.100 |
| Extended thinking | 0.412 | 0.290 | 0.232 | 0.192 | 0.160 |
| Baseline | 0.332 | 0.206 | 0.148 | 0.116 | 0.100 |

分数为比例。航空领域最佳表现来自「think」工具与优化提示的搭配；该提示给出分析客户请求时应使用的推理方式示例。优化提示示例如下：

```text
## Using the think tool

Before taking any action or responding to the user after receiving tool results, use the think tool as a scratchpad to:
- List the specific rules that apply to the current request
- Check if all required information is collected
- Verify that the planned action complies with all policies
- Iterate over tool results for correctness

Here are some examples of what to iterate over inside the think tool:
<think_tool_example_1>
User wants to cancel flight ABC123
- Need to verify: user ID, reservation ID, reason
- Check cancellation rules:
* Is it within 24h of booking?
* If not, check ticket class and insurance
- Verify no segments flown or are in the past
- Plan: collect missing info, verify rules, get confirmation
</think_tool_example_1>

<think_tool_example_2>
User wants to book 3 tickets to NYC with 2 checked bags each
- Need user ID to check:
* Membership tier for baggage allowance
* Which payments methods exist in profile
- Baggage calculation:
* Economy class × 3 passengers
* If regular member: 1 free bag each → 3 extra bags = $150
* If silver member: 2 free bags each → 0 extra bags = $0
* If gold member: 3 free bags each → 0 extra bags = $0
- Payment rules to verify:
* Max 1 travel certificate, 1 credit card, 3 gift cards
* All payment methods must be in profile
* Travel certificate remainder goes to waste
- Plan:
1. Get user ID
2. Verify membership level for bag fees
3. Check which payment methods in profile and if their combination is allowed
4. Calculate total: ticket price + any bag fees
5. Get explicit confirmation for booking
</think_tool_example_2>
```

不同方法的对比特别有意思。带优化提示的「think」工具显著优于 extended thinking 模式（后者与未提示的「think」工具表现相近）。仅「think」工具（无提示）相对基线有提升，但仍不及优化方案。

「Think」工具 + 优化提示的组合以明显优势取得最强表现，这很可能因为基准中航空策略部分复杂度高，模型从「如何思考」的示例中获益最多。

在零售领域，我们也测试了多种配置，以理解各方法的具体影响。

**Claude 3.7 Sonnet 在 Tau-Bench「零售」领域三种配置下的表现：**

| 配置 | k=1 | k=2 | k=3 | k=4 | k=5 |
|------|-----|-----|-----|-----|-----|
| "Think" + no prompt | 0.812 | 0.735 | 0.685 | 0.650 | 0.626 |
| Extended thinking | 0.770 | 0.681 | 0.623 | 0.581 | 0.548 |
| Baseline | 0.783 | 0.695 | 0.643 | 0.607 | 0.583 |

即使没有额外提示，「think」工具也取得了最高的 pass^1 分数 0.812。零售策略明显比航空领域更容易导航，Claude 仅凭有空间思考、无需进一步指导，就能提升表现。

### 来自 τ-Bench 分析的关键洞见

详细分析揭示了若干有助于你有效实现「think」工具的模式：

- **在困难领域，提示至关重要。** 仅提供「think」工具可能略有提升，但与优化提示搭配后，在困难领域收益会大幅增加。较简单的领域则可能仅靠有「think」可用就受益。
- **跨试验的一致性提升。** 使用「think」带来的改进在 pass^k 直到 k=5 时仍能保持，说明该工具帮助 Claude 更有效地处理边界与异常场景。

## 在 SWE-Bench 上的表现

评估 Claude 3.7 Sonnet 时，我们在 SWE-bench 设置中加入了类似的「think」工具，为最终取得的 SOTA 分数 0.623 做出了贡献。适配后的「think」工具定义如下：

```json
{
  "name": "think",
  "description": "Use the tool to think about something. It will not obtain new information or make any changes to the repository, but just log the thought. Use it when complex reasoning or brainstorming is needed. For example, if you explore the repo and discover the source of a bug, call this tool to brainstorm several unique ways of fixing the bug, and assess which change(s) are likely to be simplest and most effective. Alternatively, if you receive some test results, call this tool to brainstorm ways to fix the failing tests.",
  "input_schema": {
    "type": "object",
    "properties": {
      "thought": {
        "type": "string",
        "description": "Your thoughts."
      }
    },
    "required": ["thought"]
  }
}
```

我们的实验（含「think」工具 n=30 样本，不含 n=144 样本）显示，单独纳入该工具平均提升约 1.6%（Welch's t 检验：t(38.89)=6.71，p<.001，d=1.47）。

## 何时使用「think」工具

基于这些评估结果，我们识别出 Claude 最受益于「think」工具的具体场景：

1. **工具输出分析。** 当 Claude 需要在行动前仔细处理先前工具调用的输出，并可能需要回退其方法时；
2. **策略密集环境。** 当 Claude 需要遵循详细指南并验证合规时；
3. **顺序决策。** 当每一步都建立在前一步之上、出错代价高时（常见于多步领域）。

## 实现最佳实践

为从 Claude 的「think」工具中获得最大收益，我们基于 τ-bench 实验建议以下实践。

### 1. 用领域特定示例做策略性提示

最有效的方法是给出何时、如何使用「think」工具的清晰说明，例如 τ-bench 航空领域所用的那类。提供贴合你用例的示例，会显著提升模型使用「think」工具的有效性：

- 推理过程中期望的细节程度；
- 如何把复杂指令拆成可执行步骤；
- 处理常见场景的决策树；以及
- 如何检查是否已收集全部必要信息。

### 2. 把复杂指导放在系统提示中

我们发现，当说明较长或较复杂时，把关于「think」工具的指令放在系统提示中，比放在工具描述本身更有效。这能提供更广的上下文，并帮助模型更好地把思考过程融入整体行为。

## 何时不要使用「think」工具

尽管「think」工具能带来显著改进，它并不适用于所有工具使用场景，且会增加提示长度与输出 token。具体而言，我们发现在以下用例中「think」工具没有收益：

- **非顺序工具调用。** 若 Claude 只需一次工具调用，或多次并行调用就能完成任务，加入「think」不太可能有提升。
- **简单指令遵循。** 当 Claude 需要遵守的约束不多，且默认行为已足够好时，额外的「think」不太可能带来收益。

## 入门

「Think」工具是对 Claude 实现的直接补充，只需几步就能带来有意义的提升：

1. **用智能体工具使用场景测试。** 从有挑战性的用例开始——Claude 当前在策略合规或长工具调用链中的复杂推理上吃力的那些。
2. **添加工具定义。** 实现贴合你领域的「think」工具。代码量很少，却能支持更结构化的推理。也考虑在系统提示中加入何时、如何使用该工具的说明，以及与领域相关的示例。
3. **监控并精炼。** 观察 Claude 实际如何使用该工具，并调整提示以鼓励更有效的思考模式。

最好的一点是：加入该工具对表现结果的 downside 极小。除非 Claude 决定使用它，否则不会改变外部行为，也不会干扰现有工具或工作流。

## 结论

我们的研究表明，「think」工具能显著增强 Claude 3.7 Sonnet 在需要策略遵循与长链工具调用推理的复杂任务上的表现。[^1]「Think」不是万能方案，但在正确用例下能带来实质收益，且实现复杂度很低。

我们期待看到你如何用「think」工具，与 Claude 一起构建更有能力、更可靠、更透明的 AI 系统。

[^1]: 虽然我们的 τ-Bench 结果聚焦于「think」工具对 Claude 3.7 Sonnet 的提升，实验也显示 Claude 3.5 Sonnet (New) 在与 3.7 Sonnet 相同的配置下也能获得性能收益，说明该改进可推广到其他 Claude 模型。

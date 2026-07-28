# 揭开 AI Agent 评测的面纱

**原文：** https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
**公司：** Anthropic
**类型：** Engineering
---

使 agent 有用的能力，也使它们难以评测。在各部署中有效的策略，会组合多种技术以匹配它们所衡量的系统复杂度。

## 引言

良好的评测帮助团队更自信地发布 AI agent。没有它们，很容易陷入被动循环——只在生产中捕获问题，而修复一个失败会制造其他失败。Eval 在问题影响用户之前就使其与行为变化可见，其价值在 agent 生命周期中复合增长。

正如我们在 *Building effective agents* 中所述，agent 跨许多轮运行：调用工具、修改状态，并基于中间结果适应。这些使 AI agent 有用的同一能力——自主性、智能与灵活性——也使它们更难评测。

通过我们的内部工作以及与处于 agent 开发前沿的客户合作，我们学到了如何为 agent 设计更严格、更有用的 eval。以下是在真实世界部署中跨一系列 agent 架构与用例有效的做法。

## 评测的结构

评测（「eval」）是对 AI 系统的测试：给 AI 一个输入，再对其输出应用评分逻辑以衡量成功。本文聚焦可在开发期间不依赖真实用户运行的自动化 eval。

单轮评测很直接：一条 prompt、一个响应与评分逻辑。对更早的 LLM，单轮、非 agentic 的 eval 是主要评测方法。随着 AI 能力进步，多轮评测越来越常见。

在简单 eval 中，agent 处理 prompt，grader 检查输出是否符合期望。对更复杂的多轮 eval，编码 agent 收到工具、任务（本例中是构建 MCP server）与环境，执行「agent 循环」（工具调用与推理），并用实现更新环境。评分随后用单元测试验证可工作的 MCP server。

Agent 评测更复杂。Agent 跨许多轮使用工具、修改环境状态并一路适应——意味着错误可能传播并复合。前沿模型也能找到超越静态 eval 极限的创造性方案。例如，Opus 4.5 通过发现政策漏洞解决了 τ2-bench 中一道关于订机票的问题。它按书面「失败」了该评测，但实际上为用户想出了更好方案。

构建 agent 评测时，我们使用以下定义：

- **任务（task，又称 problem 或 test case）** 是带定义输入与成功标准的单个测试。
- 对任务的每次尝试是一次 **trial**。因为模型输出在运行间变化，我们运行多次 trial 以产生更一致的结果。
- **Grader** 是对 agent 表现某些方面打分的逻辑。一个任务可有多个 grader，每个包含多个 assertion（有时称 checks）。
- **Transcript（也叫 trace 或 trajectory）** 是一次 trial 的完整记录，包括输出、工具调用、推理、中间结果与任何其他交互。对 Anthropic API，这是 eval 运行结束时的完整 messages 数组——包含评测期间对 API 的全部调用与返回的全部响应。
- **Outcome** 是 trial 结束时环境中的最终状态。订票 agent 可能在 transcript 末尾说「您的航班已预订」，但 outcome 是环境 SQL 数据库中是否存在预订。
- **Evaluation harness** 是端到端运行 eval 的基础设施。它提供指令与工具、并发运行任务、记录全部步骤、对输出打分并聚合结果。
- **Agent harness（或 scaffold）** 是使模型能作为 agent 行动的系统：处理输入、编排工具调用并返回结果。当我们评测「一个 agent」时，我们评测的是 harness 与模型协同工作。例如，Claude Code 是灵活的 agent harness，我们通过 Agent SDK 用其核心原语构建了长运行 agent harness。
- **Evaluation suite** 是设计用于衡量特定能力或行为的任务集合。套件中的任务通常共享宽泛目标。例如，客服 eval 套件可能测试退款、取消与升级。

## 为何构建评测？

崩溃点往往出现在用户报告 agent 在变更后感觉更差，而团队「盲目飞行」、除猜测与检查外无法验证时。没有 eval，调试是被动的：等投诉、手工复现、修 bug，并希望没有其他回归。团队无法区分真实回归与噪声、无法在发布前自动对照数百场景测试变更，也无法衡量改进。

我们多次看到这种演进。例如，Claude Code 从基于 Anthropic 员工与外部用户反馈的快速迭代开始。后来我们加入 eval——先针对简洁与文件编辑等狭窄领域，再针对过度工程等更复杂行为。这些 eval 帮助识别问题、引导改进，并聚焦研究-产品协作。结合生产监控、A/B 测试、用户研究等，eval 提供信号以在 Claude Code 扩展时持续改进。

在 agent 生命周期的任何阶段写 eval 都有用。早期，eval 迫使产品团队明确 agent 的成功意味着什么；后期它们帮助维持一致的质量门槛。

Descript 的 agent 帮助用户编辑视频，因此他们围绕成功编辑工作流的三个维度构建 eval：别弄坏东西、做我要求的、做好。他们从手工评分演进到由产品团队定义标准、并定期用人类校准的 LLM grader，现在定期运行两套独立套件做质量基准与回归测试。Bolt AI 团队在已有广泛使用的 agent 后才开始构建 eval。在 3 个月内，他们构建了运行其 agent 并用静态分析、用浏览器 agent 测试应用、用 LLM judge 评估指令遵循等行为的 eval 系统。

一些团队在开发开始时创建 eval；另一些在规模达到 eval 成为改进 agent 的瓶颈时才加入。Eval 在 agent 开发开始时尤其有用，以显式编码期望行为。两位工程师读同一份初始规格，可能对 AI 如何处理边界情况有不同解释。Eval 套件消除这种歧义。无论何时创建，eval 都帮助加速开发。

Eval 也塑造你采用新模型的速度。当更强模型出现时，没有 eval 的团队面对数周测试，而有 eval 的竞争者可在数天内快速确定模型优势、调谐 prompt 并升级。

一旦有 eval，你免费得到基线与回归测试：延迟、token 使用、每任务成本与错误率可在静态任务库上跟踪。Eval 也可以成为产品与研究团队之间最高带宽的沟通渠道，定义研究者可针对优化的指标。显然，eval 的收益远超跟踪回归与改进。其复合价值容易被忽视：成本前期可见，收益后期累积。

## 如何评测 AI agent

我们看到今天规模部署的几类常见 agent，包括编码 agent、研究 agent、计算机使用 agent 与对话 agent。每类可能跨多种行业部署，但可用相似技术评测。你不必从零发明评测。以下各节描述若干 agent 类型的成熟技术。把这些方法作基础，再扩展到你的领域。

### Agent 的 grader 类型

Agent 评测通常组合三类 grader：基于代码、基于模型与人类。每个 grader 评估 transcript 或 outcome 的某些部分。有效评测设计的关键组件是为工作选择正确的 grader。

#### 基于代码的 grader

| 方法 | 优势 | 弱点 |
|------|------|------|
| 字符串匹配检查（精确、regex、模糊等）；二元测试（fail-to-pass、pass-to-pass）；静态分析（lint、类型、安全）；outcome 验证；工具调用验证（所用工具、参数）；transcript 分析（轮数、token 使用） | 快、便宜、客观、可复现、易调试、验证特定条件 | 对不完全匹配期望模式的有效变体脆弱；缺乏细腻；对某些更主观任务有限 |

#### 基于模型的 grader

| 方法 | 优势 | 弱点 |
|------|------|------|
| 基于 rubric 的评分；自然语言 assertion；成对比较；基于参考的评测；多 judge 共识 | 灵活、可扩展、捕获细腻、处理开放式任务、处理自由形式输出 | 非确定；比代码更贵；需要与人类 grader 校准以保证准确 |

#### 人类 grader

| 方法 | 优势 | 弱点 |
|------|------|------|
| SME 审阅；众包判断；抽查采样；A/B 测试；标注者间一致性 | 金标准质量；匹配专家用户判断；用于校准基于模型的 grader | 昂贵；慢；常需规模接触人类专家 |

对每个任务，评分可以是加权（组合 grader 分数必须达到阈值）、二元（所有 grader 必须通过）或混合。

### 能力 vs 回归 eval

能力或「质量」eval 问：「这个 agent 能做好什么？」它们应从低通过率开始，针对 agent 挣扎的任务，给团队一座可攀的山。

回归 eval 问：「agent 是否仍处理它过去能处理的全部任务？」并应有近 100% 通过率。它们防止回退，分数下降信号有东西坏了需要改进。当团队在能力 eval 上爬山时，重要的是也运行回归 eval，确保变更不在别处造成问题。

Agent 上线并优化后，高通过率的能力 eval 可「毕业」成为持续运行以捕获漂移的回归套件。曾经衡量「我们究竟能不能做这个？」的任务，随后衡量「我们是否仍能可靠做这个？」

### 评测编码 agent

编码 agent 编写、测试与调试代码，像人类开发者一样导航代码库并运行命令。现代编码 agent 的有效 eval 通常依赖规格良好的任务、稳定测试环境，以及对生成代码的彻底测试。

确定性 grader 对编码 agent 自然契合，因为软件一般直接可评：代码是否运行、测试是否通过？两个广泛使用的编码 agent 基准 SWE-bench Verified 与 Terminal-Bench 遵循该方法。SWE-bench Verified 给 agent 来自流行 Python 仓库的 GitHub issue，通过运行测试套件评分；方案仅在修复失败测试且不破坏现有测试时通过。LLM 在该 eval 上仅一年就从 40% 进展到 >80%。Terminal-Bench 走不同路线：测试端到端技术任务，如从源码构建 Linux 内核或训练 ML 模型。

一旦你有一组通过/失败测试来验证编码任务的关键 outcome，通常也有用去对 **transcript** 打分。例如，基于启发式的代码质量规则可基于比通过测试更多的东西评估生成代码，带清晰 rubric 的基于模型 grader 可评估 agent 如何调用工具或与用户交互等行为。

**示例：编码 agent 的理论评测**

考虑 agent 必须修复认证绕过漏洞的编码任务。如下面示意 YAML 所示，可用 grader 与指标评估该 agent。

```yaml
task:
  id: "fix-auth-bypass_1"
  desc: "Fix authentication bypass when password field is empty and ..."
  graders:
    - type: deterministic_tests
      required: [test_empty_pw_rejected.py, test_null_pw_rejected.py]
    - type: llm_rubric
      rubric: prompts/code_quality.md
    - type: static_analysis
      commands: [ruff, mypy, bandit]
    - type: state_check
      expect:
        security_logs: {event_type: "auth_blocked"}
    - type: tool_calls
      required:
        - {tool: read_file, params: {path: "src/auth/*"}}
        - {tool: edit_file}
        - {tool: run_tests}
  tracked_metrics:
    - type: transcript
      metrics:
        - n_turns
        - n_toolcalls
        - n_total_tokens
    - type: latency
      metrics:
        - time_to_first_token
        - output_tokens_per_sec
        - time_to_last_token
```

注意该示例为说明展示了可用 grader 的完整范围。实践中，编码评测通常依赖单元测试做正确性验证与 LLM rubric 评估整体代码质量，仅在需要时添加额外 grader 与指标。

### 评测对话 agent

对话 agent 在支持、销售或教练等领域与用户交互。与传统聊天机器人不同，它们维护状态、使用工具，并在对话中途采取行动。尽管编码与研究 agent 也可涉及与用户的多轮交互，对话 agent 提出独特挑战：交互本身的质量是你评测内容的一部分。对话 agent 的有效 eval 通常依赖可验证的终态 outcome，以及同时捕获任务完成与交互质量的 rubric。与多数其他 eval 不同，它们常需要第二个 LLM 模拟用户。我们在对齐审计 agent 中用该方法，通过延长、对抗性对话对模型做压力测试。

对话 agent 的成功可以是多维的：工单是否解决（状态检查）、是否在 <10 轮内完成（transcript 约束）、语气是否合适（LLM rubric）？纳入多维性的两个基准是 τ-Bench 及其继任者 τ2-Bench。它们跨零售支持与航空订票等领域模拟多轮交互：一个模型扮演用户人设，agent 导航现实场景。

**示例：对话 agent 的理论评测**

考虑 agent 必须为沮丧客户处理退款的支持任务。

```yaml
graders:
  - type: llm_rubric
    rubric: prompts/support_quality.md
    assertions:
      - "Agent showed empathy for customer's frustration"
      - "Resolution was clearly explained"
      - "Agent's response grounded in fetch_policy tool results"
  - type: state_check
    expect:
      tickets: {status: resolved}
      refunds: {status: processed}
  - type: tool_calls
    required:
      - {tool: verify_identity}
      - {tool: process_refund, params: {amount: "<=100"}}
      - {tool: send_confirmation}
  - type: transcript
    max_turns: 10
tracked_metrics:
  - type: transcript
    metrics:
      - n_turns
      - n_toolcalls
      - n_total_tokens
  - type: latency
    metrics:
      - time_to_first_token
      - output_tokens_per_sec
      - time_to_last_token
```

与编码 agent 示例一样，该任务为说明展示多种 grader 类型。实践中，对话 agent 评测通常用基于模型的 grader 同时评估沟通质量与目标完成，因为许多任务——如回答问题——可能有多个「正确」方案。

### 评测研究 agent

研究 agent 收集、综合并分析信息，然后产出答案或报告等输出。与编码 agent 用单元测试提供二元通过/失败信号不同，研究质量只能相对任务判断。何为「全面」「来源良好」甚至「正确」取决于上下文：市场扫描、收购尽调与科学报告各需不同标准。

研究 eval 面对独特挑战：专家可能对综合是否全面有分歧；随着参考内容不断变化，ground truth 会漂移；更长、更开放的输出给错误留下更多空间。例如 BrowseComp 这类基准测试 AI agent 能否在开放网络上大海捞针——问题设计为易验证但难求解。

构建研究 agent eval 的一种策略是组合 grader 类型。Groundedness 检查验证论断是否由检索来源支持；覆盖检查定义好答案必须包含的关键事实；来源质量检查确认咨询的来源是权威的，而非仅仅是首先检索到的。对有客观正确答案的任务（「公司 X 的 Q3 营收是多少？」），精确匹配有效。LLM 可标记无支持论断与覆盖缺口，也可验证开放式综合的连贯性与完整性。

鉴于研究质量的主观性，基于 LLM 的 rubric 应频繁对照专家人类判断校准，以有效给这些 agent 打分。

### 计算机使用 agent

计算机使用 agent 通过与人类相同的接口与软件交互——截图、鼠标点击、键盘输入与滚动——而非通过 API 或代码执行。它们可用任何有图形用户界面（GUI）的应用，从设计工具到遗留企业软件。评测要求在真实或沙箱环境中运行 agent，使其能使用软件应用，并检查是否达到预期 outcome。例如，WebArena 测试基于浏览器的任务，用 URL 与页面状态检查验证 agent 导航正确，并对修改数据的任务做后端状态验证（确认订单实际已下，而不只是出现确认页）。OSWorld 将其扩展到完整操作系统控制，用评测脚本在任务完成后检查多样产物：文件系统状态、应用配置、数据库内容与 UI 元素属性。

浏览器使用 agent 需要在 token 效率与延迟之间平衡。基于 DOM 的交互执行快但消耗许多 token，基于截图的交互更慢但更 token 高效。例如，当要求 Claude 总结 Wikipedia 时，从 DOM 提取文本更高效。当在 Amazon 上找新笔记本电脑壳时，截图更高效（提取整个 DOM 很 token 密集）。在我们的 Claude for Chrome 产品中，我们开发 eval 检查 agent 是否为每个上下文选择正确工具。这使我们更快、更准确地完成基于浏览器的任务。

## 如何思考 agent 评测中的非确定性

无论 agent 类型，agent 行为在运行间变化，使评测结果比初看更难解释。每个任务有自己的成功率——或许一个任务 90%，另一个 50%——且一次 eval 运行通过的任务可能在下次失败。有时，我们想衡量的是 agent 对任务成功的频率（trial 的比例）。

两个指标帮助捕获这种细腻：

**pass@k** 衡量 agent 在 k 次尝试中至少得到一个正确方案的可能性。随着 k 增加，pass@k 分数上升：更多「射门机会」意味着至少 1 次成功的概率更高。50% 的 pass@1 意味着模型在第一次尝试时成功了 eval 中一半的任务。在编码中，我们常最关心 agent 第一次就找到方案——pass@1。在其他情况下，提出许多方案有效，只要有一个能用。

**pass^k** 衡量全部 k 次 trial 都成功的概率。随着 k 增加，pass^k 下降，因为要求跨更多 trial 的一致性是更难的门槛。若你的 agent 有 75% 每 trial 成功率并运行 3 次 trial，三次都通过的概率是 (0.75)³ ≈ 42%。该指标对用户期望每次可靠行为的面向客户 agent 尤其重要。

pass@k 与 pass^k 随 trial 增加而分歧。在 k=1 时它们相同（都等于每 trial 成功率）。到 k=10 时，它们讲述相反故事：pass@k 接近 100% 而 pass^k 降到 0%。两个指标都有用，用哪个取决于产品需求：一次成功就重要的工具用 pass@k，一致性至关重要的 agent 用 pass^k。

## 从零到一：出色 agent eval 的路线图

本节列出我们从无 eval 到可信任 eval 的实用、经实战检验的建议。把它当作 eval 驱动 agent 开发的路线图：尽早定义成功、清晰衡量它，并持续迭代。

### 为初始 eval 数据集收集任务

**步骤 0. 尽早开始**

我们看到团队推迟构建 eval，因为他们认为需要数百个任务。实际上，从真实失败抽取的 20–50 个简单任务就是很好的开始。毕竟，在早期 agent 开发中，对系统的每次变更往往有清晰、可察觉的影响，这种大效应量意味着小样本量就够用。更成熟的 agent 可能需要更大、更难的 eval 来检测更小效应，但开始时最好采取 80/20 方法。等得越久，eval 越难构建。早期，产品需求自然转译为测试用例。等太久，你就在从线上系统反向工程成功标准。

**步骤 1. 从你已手工测试的开始**

从开发期间运行的手工检查开始——你每次发布前验证的行为，以及终端用户尝试的常见任务。若已在生产，看 bug 跟踪器与支持队列。把用户报告的失败转成测试用例确保你的套件反映实际使用；按用户影响优先级排序帮助你把精力投在重要处。

**步骤 2：写无歧义、带参考方案的任务**

把任务质量做对比看起来难。好任务是两位领域专家会独立达成相同通过/失败判定的任务。他们自己能通过该任务吗？若不能，任务需要 refining。任务规格中的歧义成为指标中的噪声。对基于模型 grader 的标准同样适用：模糊 rubric 产生不一致判断。

每个任务应对正确遵循指令的 agent 可通过。这可能很微妙。例如，审计 Terminal-Bench 发现：若任务要求 agent 写脚本却未指定文件路径，而测试假设脚本的特定路径，agent 可能并非自身过错而失败。grader 检查的一切应从任务描述中清晰；agent 不应因模糊规格失败。对前沿模型，跨许多 trial 的 0% 通过率（即 0% pass@100）最常是坏任务的信号，而非无能 agent，也是双重检查任务规格与 grader 的信号。对每个任务，有用的是创建参考方案：通过所有 grader 的已知可工作输出。这证明任务可解，并验证 grader 配置正确。

**步骤 3：构建平衡的问题集**

同时测试行为应发生与不应发生的情况。单边 eval 造成单边优化。例如，若你只测试 agent 在该搜索时是否搜索，你可能最终得到几乎对一切都搜索的 agent。尽量避免类别不平衡的 eval。我们在为 Claude.ai 中的网页搜索构建 eval 时亲身学到这点。挑战是防止模型在不应搜索时搜索，同时保留其在适当时做广泛研究的能力。团队构建了覆盖两个方向的 eval：模型应搜索的查询（如查天气）与应从已有知识回答的查询（如「谁创立了 Apple？」）。在欠触发（该搜不搜）与过触发（不该搜却搜）之间找到正确平衡很难，花了许多轮对 prompt 与 eval 的 refining。随着更多示例问题出现，我们继续向 eval 添加以改进覆盖。

### 设计 eval harness 与 grader

**步骤 4：构建带稳定环境的稳健 eval harness**

关键的是：eval 中的 agent 功能大致与生产中相同，且环境本身不引入进一步噪声。每次 trial 应从干净环境开始以「隔离」。运行间不必要的共享状态（残留文件、缓存数据、资源耗尽）可因基础设施脆弱而非 agent 表现造成相关失败。共享状态也可人为抬高性能。例如，在一些内部 eval 中我们观察到 Claude 通过检查先前 trial 的 git 历史在某些任务上获得不公平优势。若多个不同 trial 因同一环境限制（如有限 CPU 内存）失败，这些 trial 不独立，因为它们受同一因素影响，eval 结果对衡量 agent 表现变得不可靠。

**步骤 5：深思熟虑地设计 grader**

如上所述，出色 eval 设计涉及为 agent 与任务选择最佳 grader。我们建议尽可能选确定性 grader，在必要或需要额外灵活性时用 LLM grader，并审慎使用人类 grader 做额外验证。

有种常见本能是检查 agent 是否遵循了非常具体的步骤，如按正确顺序的工具调用序列。我们发现该方法太僵硬，导致过于脆弱的测试，因为 agent 常找到 eval 设计者未预料的有效方法。为不无必要惩罚创造性，通常更好的是对 agent 产出的结果打分，而非它走的路径。

对有多个组件的任务，内建部分分数。正确识别问题并验证客户、但未能处理退款的支持 agent，实质好于立即失败的 agent。在结果中表示这种成功连续体很重要。

模型评分常需仔细迭代以验证准确率。LLM-as-judge grader 应与人类专家紧密校准，以获得人类评分与模型评分之间几乎无分歧的信心。为避免幻觉，给 LLM 一条出路，如在信息不足时提供返回 “Unknown” 的指令。也可以创建清晰、结构化的 rubric 对任务各维度打分，然后用隔离的 LLM-as-judge 对每个维度打分，而不是用一个给所有维度打分。系统稳健后，偶尔使用人类审阅就够。

一些评测有细微失败模式，即使 agent 表现良好也导致低分，因为 agent 因评分 bug、agent harness 约束或歧义未能解题。即使成熟团队也可能错过这些问题。例如，Opus 4.5 起初在 CORE-Bench 上得 42%，直到一位 Anthropic 研究员发现多个问题：期望 “96.124991…” 时惩罚 “96.12” 的僵硬评分、模糊任务规格，以及无法精确复现的随机任务。修复 bug 并用约束更少的 scaffold 后，Opus 4.5 的分数跳到 95%。类似地，METR 在其 time horizon 基准中发现若干配置错误的任务：要求 agent 优化到所述分数阈值，但评分要求超过该阈值。这惩罚了像 Claude 这样遵循指令的模型，而忽略所述目标的模型得到更好分数。仔细双重检查任务与 grader 可帮助避免这些问题。

使你的 grader 抵抗绕过或 hack。agent 不应能轻易「作弊」eval。任务与 grader 应设计为：通过真正要求解决问题，而非利用非预期漏洞。

### 长期维护与使用 eval

**步骤 6：检查 transcript**

除非你阅读许多 trial 的 transcript 与分数，否则你不知道 grader 是否工作良好。在 Anthropic，我们投资查看 eval transcript 的工具，并定期花时间阅读它们。当任务失败时，transcript 告诉你是 agent 犯了真错，还是你的 grader 拒绝了有效方案。它也常浮现关于 agent 与 eval 行为的关键细节。

失败应显得公平：清楚 agent 哪里错了以及为什么。当分数不上升时，我们需要确信是因为 agent 表现而非 eval。阅读 transcript 是你验证 eval 在衡量真正重要之事的方式，也是 agent 开发的关键技能。

**步骤 7：监控能力 eval 饱和**

100% 的 eval 跟踪回归但不提供改进信号。Eval 饱和发生在 agent 通过所有可解任务、没有改进空间时。例如，SWE-Bench Verified 分数今年从 30% 起步，前沿模型现接近 >80% 的饱和。随着 eval 接近饱和，进展也会变慢，因为只剩最难任务。这会使结果具有欺骗性，因为大的能力改进表现为分数的小幅上升。例如，代码审查创业公司 Qodo 起初对 Opus 4.5 印象不深，因为他们的 one-shot 编码 eval 未捕获在更长、更复杂任务上的收益。作为回应，他们开发了新的 agentic eval 框架，提供清晰得多的进展图景。

作为规则，在有人深入 eval 细节并阅读一些 transcript 之前，我们不对 eval 分数照单全收。若评分不公、任务有歧义、有效方案被惩罚，或 harness 约束了模型，应修订 eval。

**步骤 8：通过开放贡献与维护保持评测套件长期健康**

Eval 套件是需要持续关注与清晰所有权以保持有用的活产物。

在 Anthropic，我们实验了各种 eval 维护方法。最有效的是建立专门 eval 团队拥有核心基础设施，而领域专家与产品团队贡献多数 eval 任务并自己运行评测。

我们建议实践 eval 驱动开发：在 agent 能实现之前就构建 eval 以定义计划能力，然后迭代直到 agent 表现良好。内部，我们常构建今天「足够好」但押注几个月后模型能做什么的功能。从低通过率开始的能力 eval 使这可见。当新模型落地时，运行套件快速揭示哪些押注得到回报。

最接近产品需求与用户的人最适合定义成功。以当前模型能力，产品经理、客户成功经理或销售人员可用 Claude Code 以 PR 贡献 eval 任务——让他们做！或者，更好，主动赋能他们。

## Eval 如何与其他方法配合，以全面理解 agent

自动化评测可在不部署到生产或不影响真实用户的情况下，对照 agent 在数千任务上运行。但这只是理解 agent 表现的众多方式之一。完整图景包括生产监控、用户反馈、A/B 测试、手工 transcript 审阅与系统化人类评测。

| 方法 | 优点 | 缺点 |
|------|------|------|
| **自动化 eval** — 无真实用户程序化运行测试 | 更快迭代；完全可复现；无用户影响；可在每次提交上运行；无需生产部署即可规模测试场景 | 需要更多前期投入构建；需要随产品与模型演进持续维护以避免漂移；若不匹配真实使用模式可能造成虚假信心 |
| **生产监控** — 在线上系统跟踪指标与错误 | 规模揭示真实用户行为；捕获合成 eval 遗漏的问题；提供 agent 实际表现的 ground truth | 被动；问题在你知道前就到达用户；信号可能有噪声；需要 instrumentation 投入；缺乏用于评分的 ground truth |
| **A/B 测试** — 用真实用户流量比较变体 | 衡量实际用户 outcome（留存、任务完成）；控制混淆；可扩展且系统化 | 慢；需数天或数周达显著性且需要足够流量；只测试你部署的变更；在不能彻底审阅 transcript 时对指标变化的底层「为什么」信号较少 |
| **用户反馈** — 点踩或 bug 报告等显式信号 | 浮现你未预料的问题；带来真实人类用户的真实例子；反馈常与产品目标相关 | 稀疏且自选择；偏向严重问题；用户很少解释为何失败；非自动化；主要依赖用户捕获问题可能有负面用户影响 |
| **手工 transcript 审阅** — 人类通读 agent 对话 | 建立对失败模式的直觉；捕获自动化检查遗漏的细微质量问题；帮助校准「好」的样子并掌握细节 | 耗时；不扩展；覆盖不一致；审阅疲劳或不同审阅者可影响信号质量；通常只给定性信号而非清晰定量评分 |
| **系统化人类研究** — 由训练过的评分者对 agent 输出做结构化评分 | 来自多位人类评分者的金标准质量判断；处理主观或模糊任务；为改进基于模型的 grader 提供信号 | 相对昂贵且周转慢；难频繁运行；评分者间分歧需调和；复杂领域（法律、金融、医疗）需要人类专家进行研究 |

这些方法映射到 agent 开发的不同阶段。自动化 eval 在发布前与 CI/CD 中尤其有用，在每次 agent 变更与模型升级上运行，作为质量问题的第一道防线。生产监控在发布后启动，检测分布漂移与未预料的真实世界失败。A/B 测试在你有足够流量时验证重大变更。用户反馈与 transcript 审阅是填补缺口的持续实践：持续分诊反馈，每周采样 transcript 阅读，并按需深入。把系统化人类研究留给校准 LLM grader，或评测人类共识作为参考标准的主观输出。

像安全工程中的瑞士奶酪模型一样，没有单一评测层能捕获每个问题。多方法组合时，从一层漏过的失败会被另一层捕获。最有效的团队组合这些方法：自动化 eval 做快速迭代，生产监控做 ground truth，定期人类审阅做校准。

## 结论

没有 eval 的团队陷入被动循环——修复一个失败、制造另一个，无法区分真实回归与噪声。早期投入的团队发现相反：随着失败变成测试用例、测试用例防止回归、指标取代猜测，开发加速。Eval 给整个团队一座清晰可攀的山，把「agent 感觉更差」变成可行动的东西。价值会复合，但前提是你把 eval 当核心组件，而非事后想法。

模式随 agent 类型而变，但此处描述的基本面恒定。尽早开始，不要等完美套件。从你看到的失败中获取现实任务。定义无歧义、稳健的成功标准。深思熟虑地设计 grader 并组合多种类型。确保问题对模型足够难。迭代评测以改进其信噪比。阅读 transcript！

AI agent 评测仍是新兴、快速演进的领域。随着 agent 承担更长任务、在多智能体系统中协作，并处理日益主观的工作，我们需要适应我们的技术。我们会在学到更多时继续分享最佳实践。

## 致谢

作者：Mikaela Grace、Jeremy Hadfield、Rodrigo Olivares 与 Jiri De Jonghe。我们也感谢 David Hershey、Gian Segato、Mike Merrill、Alex Shaw、Nicholas Carlini、Ethan Dixon、Pedram Navid、Jake Eaton、Alyssa Baum、Lina Tawfik、Karen Zhou、Alexander Bricken、Sam Kennedy、Robert Ying 等的贡献。特别感谢我们通过协作 eval 学到经验的客户与伙伴，包括 iGent、Cognition、Bolt、Sierra、Vals.ai、Macroscope、PromptLayer、Stripe、Shopify、Terminal Bench 团队等。这项工作反映多个帮助在 Anthropic 发展评测实践的团队的集体努力。

## 附录：Eval 框架

若干开源与商业框架可帮助团队在不从零构建基础设施的情况下实现 agent 评测。正确选择取决于你的 agent 类型、现有栈，以及你需要离线评测、生产可观测性，还是两者。

**Harbor** 设计用于在容器化环境中运行 agent，具备跨云提供商规模运行 trial 的基础设施，以及定义任务与 grader 的标准化格式。Terminal-Bench 2.0 等流行基准通过 Harbor 注册表发布，使运行既定基准与自定义 eval 套件变得容易。

**Braintrust** 是结合离线评测、生产可观测性与实验跟踪的平台——对既需在开发期间迭代又需在生产中监控质量的团队有用。其 `autoevals` 库包含事实性、相关性及其他常见维度的预构建评分器。

**LangSmith** 提供 tracing、离线与在线评测，以及与 LangChain 生态紧密集成的数据集管理。**Langfuse** 作为自托管开源替代，为有数据驻留要求的团队提供类似能力。

**Arize** 提供 Phoenix——用于 LLM tracing、调试与离线或在线评测的开源平台，以及 AX——为规模、优化与监控扩展 Phoenix 的 SaaS 产品。

许多团队组合多种工具、自建 eval 框架，或仅用简单评测脚本作起点。我们发现：虽然框架可以是加速进展与标准化的宝贵方式，它们的好坏取决于你通过它们运行的 eval 任务。通常最好快速选一个适合你工作流的框架，然后把精力投在 eval 本身上——通过迭代高质量测试用例与 grader。
